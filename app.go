package main

import (
	"context"
	"database/sql"
	"encoding/base64"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"unicode/utf8"

	"github.com/wailsapp/wails/v2/pkg/runtime"
	_ "modernc.org/sqlite"
)

const (
	maxNameRunes = 30
	maxLogoBytes = 2 << 20
	maxTeams     = 8
)

// Logo preset berada di frontend/public/logos. Path absolut agar dilayani dari root aset Wails.
var presetTeams = []struct{ name, logo string }{
	{"ONIC ID", "/logos/fnatic_onic.png"},
	{"Alter Ego", "/logos/Alter_Ego.png"},
	{"Geek Fam ID", "/logos/Geek_fam.png"},
	{"Team Liquid ID", "/logos/Team_liquid.png"},
	{"Team Falcons", "/logos/falcons.png"},
	{"Team Vitality", "/logos/Team_vitality.png"},
	{"Evos ID", "/logos/Evos.png"},
}

var logoTypes = map[string]bool{"image/png": true, "image/jpeg": true, "image/webp": true}

// App memegang koneksi DB. Aksi tulis dijalankan satu per satu lewat mu.
type App struct {
	ctx context.Context
	db  *sql.DB
	mu  sync.Mutex
}

// State adalah seluruh data yang dibaca frontend.
// Phase: NONE (roster disusun, belum ada season), REGULAR, PLAYOFFS, FINISHED.
type State struct {
	Phase            string     `json:"phase"`
	SeasonNumber     int        `json:"seasonNumber"`
	UserID           int        `json:"userId"`
	Teams            []Team     `json:"teams"`
	Matches          []Match    `json:"matches"`
	Standings        []Standing `json:"standings"`
	NextMatchID      int        `json:"nextMatchId"`
	MSeriesQualified bool       `json:"mSeriesQualified"`
	MSeriesTeamIDs   []int      `json:"mSeriesTeamIds"`
	ChampionID       int        `json:"championId"`
}

// querier dipenuhi *sql.DB dan *sql.Tx.
type querier interface {
	Exec(query string, args ...any) (sql.Result, error)
	Query(query string, args ...any) (*sql.Rows, error)
	QueryRow(query string, args ...any) *sql.Row
}

func NewApp() *App {
	return &App{}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	db, err := openDB(dbPath())
	if err != nil {
		// Tanpa DB aplikasi tidak bisa menyimpan apa pun. Hentikan.
		panic(fmt.Sprintf("buka database: %v", err))
	}
	a.db = db
}

func (a *App) shutdown(ctx context.Context) {
	if a.db != nil {
		_ = a.db.Close()
	}
}

// dbPath menaruh file di folder data pengguna agar tidak hilang saat app dipindah.
func dbPath() string {
	dir, err := os.UserConfigDir()
	if err != nil {
		dir = "."
	}
	dir = filepath.Join(dir, "mpl-generator")
	_ = os.MkdirAll(dir, 0o755)
	return filepath.Join(dir, "mpl.db")
}

// appVersion ditampilkan di layar Tentang. Samakan dengan info.productVersion di wails.json.
const appVersion = "1.0.0"

// allowedURLs membatasi tautan yang boleh dibuka dari aplikasi. Input dari frontend tidak dipercaya.
var allowedURLs = map[string]bool{
	"https://linkedin.com/in/ravikomuhammadraihanyusi": true,
	"https://www.instagram.com/ravikomuhammad/":        true,
	"https://github.com/RavikoMuhammadRaihanYusi12":    true,
	"https://tinyurl.com/vikop5porto":                  true,
}

func (a *App) GetVersion() string {
	return appVersion
}

// OpenURL membuka tautan di browser sistem. Hanya tautan di allowedURLs yang diterima.
func (a *App) OpenURL(url string) error {
	if !allowedURLs[url] {
		return errors.New("tautan tidak diizinkan")
	}
	runtime.BrowserOpenURL(a.ctx, url)
	return nil
}

// Quit menutup aplikasi lewat jalur resmi Wails, jadi OnShutdown tetap jalan.
func (a *App) Quit() {
	runtime.Quit(a.ctx)
}

// ToggleFullscreen beralih antara layar penuh dan jendela biasa.
func (a *App) ToggleFullscreen() {
	if runtime.WindowIsFullscreen(a.ctx) {
		runtime.WindowUnfullscreen(a.ctx)
		return
	}
	runtime.WindowFullscreen(a.ctx)
}

func (a *App) GetState() (State, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	return loadState(a.db)
}

// CreateTeam membuat tim user dan 7 tim preset. Hanya bisa dipanggil saat belum ada tim.
// logoDataURL kosong jika user tidak memilih logo.
func (a *App) CreateTeam(name, logoDataURL string) (State, error) {
	a.mu.Lock()
	defer a.mu.Unlock()

	name, err := cleanName(name)
	if err != nil {
		return State{}, err
	}
	if err := checkLogo(logoDataURL); err != nil {
		return State{}, err
	}

	return a.write(func(tx *sql.Tx) error {
		n, err := teamCount(tx)
		if err != nil {
			return err
		}
		if n > 0 {
			return errors.New("tim sudah dibuat")
		}
		if _, err := insertTeam(tx, name, logoDataURL, true); err != nil {
			return err
		}
		for _, p := range presetTeams {
			if _, err := insertTeam(tx, p.name, p.logo, false); err != nil {
				return err
			}
		}
		return nil
	})
}

// AddTeam menambah tim baru sebelum season dimulai. Roster maksimal maxTeams.
func (a *App) AddTeam(name, logoDataURL string) (State, error) {
	a.mu.Lock()
	defer a.mu.Unlock()

	name, err := cleanName(name)
	if err != nil {
		return State{}, err
	}
	if err := checkLogo(logoDataURL); err != nil {
		return State{}, err
	}

	return a.write(func(tx *sql.Tx) error {
		if err := requireRosterOpen(tx); err != nil {
			return err
		}
		n, err := teamCount(tx)
		if err != nil {
			return err
		}
		if n >= maxTeams {
			return fmt.Errorf("maksimal %d tim", maxTeams)
		}
		_, err = insertTeam(tx, name, logoDataURL, false)
		return err
	})
}

// UpdateTeam mengubah nama tim. logoDataURL kosong berarti logo tidak diubah.
// Boleh dipanggil kapan saja, termasuk saat season berjalan.
func (a *App) UpdateTeam(id int, name, logoDataURL string) (State, error) {
	a.mu.Lock()
	defer a.mu.Unlock()

	name, err := cleanName(name)
	if err != nil {
		return State{}, err
	}
	if err := checkLogo(logoDataURL); err != nil {
		return State{}, err
	}

	return a.write(func(tx *sql.Tx) error {
		if logoDataURL == "" {
			return requireOne(tx.Exec(`UPDATE teams SET name = ? WHERE id = ?`, name, id))
		}
		return requireOne(tx.Exec(`UPDATE teams SET name = ?, logo_url = ? WHERE id = ?`, name, logoDataURL, id))
	})
}

// DeleteTeam menghapus tim sebelum season dimulai. Tim user tidak bisa dihapus.
func (a *App) DeleteTeam(id int) (State, error) {
	a.mu.Lock()
	defer a.mu.Unlock()

	return a.write(func(tx *sql.Tx) error {
		if err := requireRosterOpen(tx); err != nil {
			return err
		}
		var isUser bool
		if err := tx.QueryRow(`SELECT is_user FROM teams WHERE id = ?`, id).Scan(&isUser); err != nil {
			return errors.New("tim tidak ditemukan")
		}
		if isUser {
			return errors.New("tim kamu tidak bisa dihapus")
		}
		return requireOne(tx.Exec(`DELETE FROM teams WHERE id = ?`, id))
	})
}

// StartSeason membuka season 1 dan menjadwalkan regular season. Roster harus tepat maxTeams tim.
func (a *App) StartSeason() (State, error) {
	a.mu.Lock()
	defer a.mu.Unlock()

	return a.write(func(tx *sql.Tx) error {
		if err := requireRosterOpen(tx); err != nil {
			return err
		}
		teams, err := loadTeams(tx)
		if err != nil {
			return err
		}
		if len(teams) != maxTeams {
			return fmt.Errorf("butuh tepat %d tim, sekarang %d", maxTeams, len(teams))
		}
		if _, err := tx.Exec(`INSERT INTO seasons (season_number, status) VALUES (1, 'REGULAR')`); err != nil {
			return err
		}
		ids := make([]int, 0, len(teams))
		for _, t := range teams {
			ids = append(ids, t.ID)
		}
		return insertRegularMatches(tx, ids)
	})
}

// SimulateRegularUntil memainkan match AI sampai ronde round. Match user tidak disentuh.
func (a *App) SimulateRegularUntil(round int) (State, error) {
	a.mu.Lock()
	defer a.mu.Unlock()

	return a.write(func(tx *sql.Tx) error {
		if err := requirePhase(tx, "REGULAR"); err != nil {
			return err
		}
		teams, matches, err := loadAll(tx)
		if err != nil {
			return err
		}
		ranks := rankOf(standings(teams, matches))
		uid := userTeamID(teams)
		for _, m := range matches {
			if m.Stage != stageRegular || m.Completed || m.Round > round || m.involves(uid) {
				continue
			}
			games := seriesGames(winProb(ranks[m.TeamA], ranks[m.TeamB]), m.BestOf, rand.Float64)
			if err := saveSeries(tx, m, games); err != nil {
				return err
			}
		}
		return afterChange(tx)
	})
}

// SubmitMatch menyimpan hasil match user. userWonGames[i] true berarti user menang game ke-i.
// Hanya match user yang paling awal belum selesai yang boleh diisi.
func (a *App) SubmitMatch(matchID int, userWonGames []bool) (State, error) {
	a.mu.Lock()
	defer a.mu.Unlock()

	return a.write(func(tx *sql.Tx) error {
		teams, matches, err := loadAll(tx)
		if err != nil {
			return err
		}
		uid := userTeamID(teams)
		next, ok := nextUserMatch(matches, uid)
		if !ok || next.ID != matchID {
			return errors.New("hanya match kamu yang sedang berjalan yang bisa diisi")
		}
		games := userWonGames
		if next.TeamB == uid {
			games = invert(userWonGames)
		}
		if !validSeries(games, next.BestOf) {
			return errors.New("skor series tidak valid")
		}
		if err := saveSeries(tx, next, games); err != nil {
			return err
		}
		return afterChange(tx)
	})
}

// AdvancePlayoffs memainkan match AI playoff sampai match user berikutnya atau sampai bracket habis.
func (a *App) AdvancePlayoffs() (State, error) {
	a.mu.Lock()
	defer a.mu.Unlock()

	return a.write(func(tx *sql.Tx) error {
		if err := requirePhase(tx, "PLAYOFFS"); err != nil {
			return err
		}
		for {
			if err := createReadyNodes(tx); err != nil {
				return err
			}
			teams, matches, err := loadAll(tx)
			if err != nil {
				return err
			}
			m, ok := firstOpenPlayoff(matches)
			if !ok || m.involves(userTeamID(teams)) {
				break
			}
			ranks := rankOf(standings(teams, matches))
			games := seriesGames(winProb(ranks[m.TeamA], ranks[m.TeamB]), m.BestOf, rand.Float64)
			if err := saveSeries(tx, m, games); err != nil {
				return err
			}
		}
		return afterChange(tx)
	})
}

// NextSeason membuka season berikutnya setelah season aktif selesai. Tim tetap sama.
// Match dan skor season sebelumnya tetap di tabel matches dan games.
func (a *App) NextSeason() (State, error) {
	a.mu.Lock()
	defer a.mu.Unlock()

	return a.write(func(tx *sql.Tx) error {
		if err := requirePhase(tx, "FINISHED"); err != nil {
			return err
		}
		num, err := currentSeasonNumber(tx)
		if err != nil {
			return err
		}
		if _, err := tx.Exec(`INSERT INTO seasons (season_number, status) VALUES (?, 'REGULAR')`, num+1); err != nil {
			return err
		}
		teams, err := loadTeams(tx)
		if err != nil {
			return err
		}
		ids := make([]int, 0, len(teams))
		for _, t := range teams {
			ids = append(ids, t.ID)
		}
		return insertRegularMatches(tx, ids)
	})
}

// insertRegularMatches menjadwalkan regular season untuk season yang paling baru.
func insertRegularMatches(q querier, ids []int) error {
	for _, p := range regularSchedule(ids) {
		_, err := q.Exec(`INSERT INTO matches
			(season_id, round, stage, team_a_id, team_b_id, best_of, score_a, score_b, is_completed)
			VALUES ((SELECT MAX(id) FROM seasons), ?, 'REGULAR', ?, ?, ?, 0, 0, 0)`,
			p.round, p.a, p.b, regularBestOf)
		if err != nil {
			return err
		}
	}
	return nil
}

// write menjalankan fn dalam satu transaksi, lalu mengembalikan state setelah commit.
func (a *App) write(fn func(*sql.Tx) error) (State, error) {
	tx, err := a.db.Begin()
	if err != nil {
		return State{}, err
	}
	defer func() { _ = tx.Rollback() }()
	if err := fn(tx); err != nil {
		return State{}, err
	}
	if err := tx.Commit(); err != nil {
		return State{}, err
	}
	return loadState(a.db)
}

func loadState(q querier) (State, error) {
	status, err := seasonStatus(q)
	if err != nil {
		return State{}, err
	}
	if status == "" {
		teams, err := loadTeams(q)
		if err != nil {
			return State{}, err
		}
		return State{
			Phase:     "NONE",
			UserID:    userTeamID(teams),
			Teams:     teams,
			Matches:   []Match{},
			Standings: standings(teams, nil),
		}, nil
	}
	teams, matches, err := loadAll(q)
	if err != nil {
		return State{}, err
	}
	num, err := currentSeasonNumber(q)
	if err != nil {
		return State{}, err
	}
	uid := userTeamID(teams)
	st := State{
		Phase:        status,
		SeasonNumber: num,
		UserID:       uid,
		Teams:        teams,
		Matches:      matches,
		Standings:    standings(teams, matches),
	}
	prev := prevRanks(teams, matches)
	for i := range st.Standings {
		st.Standings[i].PrevRank = prev[st.Standings[i].TeamID]
	}
	if next, ok := nextUserMatch(matches, uid); ok {
		st.NextMatchID = next.ID
	}
	done := completedBySlot(matches)
	st.MSeriesTeamIDs = mSeriesQualifiers(done)
	for _, id := range st.MSeriesTeamIDs {
		if id == uid {
			st.MSeriesQualified = true
		}
	}
	if gf, ok := done["GF"]; ok {
		st.ChampionID = winnerOf(gf)
	}
	return st, nil
}

func seasonStatus(q querier) (string, error) {
	var s string
	err := q.QueryRow(`SELECT status FROM seasons ORDER BY id DESC LIMIT 1`).Scan(&s)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	return s, err
}

func currentSeasonNumber(q querier) (int, error) {
	var n int
	err := q.QueryRow(`SELECT season_number FROM seasons ORDER BY id DESC LIMIT 1`).Scan(&n)
	return n, err
}

func setStatus(q querier, s string) error {
	_, err := q.Exec(`UPDATE seasons SET status = ? WHERE id = (SELECT MAX(id) FROM seasons)`, s)
	return err
}

func requirePhase(q querier, want string) error {
	s, err := seasonStatus(q)
	if err != nil {
		return err
	}
	if s != want {
		return fmt.Errorf("aksi ini hanya di fase %s, sekarang %s", want, s)
	}
	return nil
}

// requireRosterOpen: roster boleh diubah hanya sebelum season pertama dimulai.
func requireRosterOpen(q querier) error {
	s, err := seasonStatus(q)
	if err != nil {
		return err
	}
	if s != "" {
		return errors.New("roster terkunci setelah season dimulai")
	}
	return nil
}

// requireOne memastikan tepat satu baris terpengaruh. Nol baris berarti id tidak ada.
func requireOne(res sql.Result, err error) error {
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n != 1 {
		return errors.New("tim tidak ditemukan")
	}
	return nil
}

func loadAll(q querier) ([]Team, []Match, error) {
	teams, err := loadTeams(q)
	if err != nil {
		return nil, nil, err
	}
	matches, err := loadMatches(q)
	if err != nil {
		return nil, nil, err
	}
	return teams, matches, nil
}

func loadTeams(q querier) ([]Team, error) {
	rows, err := q.Query(`SELECT id, name, COALESCE(logo_url, ''), is_user FROM teams ORDER BY id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Team{}
	for rows.Next() {
		var t Team
		if err := rows.Scan(&t.ID, &t.Name, &t.LogoURL, &t.IsUser); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

// loadMatches membaca match season yang paling baru.
func loadMatches(q querier) ([]Match, error) {
	var id int
	if err := q.QueryRow(`SELECT COALESCE(MAX(id), 0) FROM seasons`).Scan(&id); err != nil {
		return nil, err
	}
	return loadMatchesFor(q, id)
}

// loadMatchesFor membaca match satu season.
func loadMatchesFor(q querier, seasonID int) ([]Match, error) {
	rows, err := q.Query(`SELECT id, round, stage, COALESCE(bracket_slot, ''), team_a_id, team_b_id, best_of,
		COALESCE(score_a, 0), COALESCE(score_b, 0), is_completed
		FROM matches WHERE season_id = ? ORDER BY id`, seasonID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Match{}
	for rows.Next() {
		var m Match
		if err := rows.Scan(&m.ID, &m.Round, &m.Stage, &m.Slot, &m.TeamA, &m.TeamB, &m.BestOf,
			&m.ScoreA, &m.ScoreB, &m.Completed); err != nil {
			return nil, err
		}
		m.Label = labelFor(m)
		out = append(out, m)
	}
	return out, rows.Err()
}

func teamCount(q querier) (int, error) {
	var n int
	err := q.QueryRow(`SELECT COUNT(*) FROM teams`).Scan(&n)
	return n, err
}

func insertTeam(q querier, name, logoURL string, isUser bool) (int64, error) {
	user := 0
	if isUser {
		user = 1
	}
	res, err := q.Exec(`INSERT INTO teams (name, logo_url, is_user) VALUES (?, ?, ?)`, name, logoURL, user)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func userTeamID(teams []Team) int {
	for _, t := range teams {
		if t.IsUser {
			return t.ID
		}
	}
	return 0
}

// saveSeries menulis game per game dan skor akhir match.
func saveSeries(q querier, m Match, games []bool) error {
	a, b := countWins(games)
	winner := m.TeamB
	if a > b {
		winner = m.TeamA
	}
	for i, g := range games {
		w := m.TeamB
		if g {
			w = m.TeamA
		}
		if _, err := q.Exec(`INSERT INTO games (match_id, game_no, winner_id) VALUES (?, ?, ?)`, m.ID, i+1, w); err != nil {
			return err
		}
	}
	_, err := q.Exec(`UPDATE matches SET score_a = ?, score_b = ?, winner_id = ?, is_completed = 1 WHERE id = ?`,
		a, b, winner, m.ID)
	return err
}

// createReadyNodes menambah match playoff untuk node bracket yang kedua timnya sudah diketahui.
func createReadyNodes(q querier) error {
	teams, matches, err := loadAll(q)
	if err != nil {
		return err
	}
	if !allRegularDone(matches) {
		return nil
	}
	seeds := seedIDs(standings(teams, matches))
	done := completedBySlot(matches)
	exists := make(map[string]bool, len(matches))
	for _, m := range matches {
		exists[m.Slot] = true
	}
	for i, n := range bracket {
		if exists[n.slot] {
			continue
		}
		a, okA := resolve(n.a, seeds, done)
		b, okB := resolve(n.b, seeds, done)
		if !okA || !okB {
			continue
		}
		_, err := q.Exec(`INSERT INTO matches
			(season_id, round, stage, bracket_slot, team_a_id, team_b_id, best_of, score_a, score_b, is_completed)
			VALUES ((SELECT MAX(id) FROM seasons), ?, ?, ?, ?, ?, ?, 0, 0, 0)`,
			i+1, n.stage, n.slot, a, b, n.bestOf)
		if err != nil {
			return err
		}
	}
	return nil
}

// afterChange memajukan status season dan membuat match playoff yang sudah siap.
func afterChange(q querier) error {
	status, err := seasonStatus(q)
	if err != nil {
		return err
	}
	if status == "REGULAR" {
		_, matches, err := loadAll(q)
		if err != nil {
			return err
		}
		if allRegularDone(matches) {
			if err := setStatus(q, "PLAYOFFS"); err != nil {
				return err
			}
			status = "PLAYOFFS"
		}
	}
	if status == "PLAYOFFS" {
		if err := createReadyNodes(q); err != nil {
			return err
		}
		_, matches, err := loadAll(q)
		if err != nil {
			return err
		}
		if _, ok := completedBySlot(matches)["GF"]; ok {
			return setStatus(q, "FINISHED")
		}
	}
	return nil
}

// cleanName memangkas spasi dan memastikan panjang nama sesuai batas. Ini batas kepercayaan.
func cleanName(s string) (string, error) {
	s = strings.TrimSpace(s)
	if n := utf8.RuneCountInString(s); n == 0 || n > maxNameRunes {
		return "", errors.New("nama tim harus 1-30 karakter")
	}
	return s, nil
}

// checkLogo memvalidasi data URL logo. Ini batas kepercayaan: input dari frontend.
// String kosong dianggap tidak ada logo.
func checkLogo(dataURL string) error {
	if dataURL == "" {
		return nil
	}
	meta, payload, ok := strings.Cut(dataURL, ",")
	mime, isB64 := strings.CutSuffix(strings.TrimPrefix(meta, "data:"), ";base64")
	if !ok || !isB64 || !logoTypes[mime] {
		return errors.New("logo harus PNG, JPG, atau WEBP")
	}
	raw, err := base64.StdEncoding.DecodeString(payload)
	if err != nil {
		return errors.New("logo tidak valid")
	}
	if len(raw) > maxLogoBytes {
		return errors.New("ukuran logo maksimal 2 MB")
	}
	return nil
}
