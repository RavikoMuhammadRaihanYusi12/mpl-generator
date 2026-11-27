package main

import (
	"fmt"
	"math"
	"sort"
)

const (
	stageRegular  = "REGULAR"
	regularBestOf = 3
	playoffTeams  = 6
)

type Team struct {
	ID      int    `json:"id"`
	Name    string `json:"name"`
	LogoURL string `json:"logoUrl"`
	IsUser  bool   `json:"isUser"`
}

type Match struct {
	ID        int    `json:"id"`
	Round     int    `json:"round"`
	Stage     string `json:"stage"`
	Slot      string `json:"slot"`
	Label     string `json:"label"`
	TeamA     int    `json:"teamA"`
	TeamB     int    `json:"teamB"`
	BestOf    int    `json:"bestOf"`
	ScoreA    int    `json:"scoreA"`
	ScoreB    int    `json:"scoreB"`
	Completed bool   `json:"completed"`
}

func (m Match) involves(teamID int) bool {
	return m.TeamA == teamID || m.TeamB == teamID
}

type Standing struct {
	TeamID     int `json:"teamId"`
	Rank       int `json:"rank"`
	PrevRank   int `json:"prevRank"`
	Wins       int `json:"wins"`
	Losses     int `json:"losses"`
	GameWins   int `json:"gameWins"`
	GameLosses int `json:"gameLosses"`
}

type pairing struct{ round, a, b int }

// regularSchedule memakai circle method. Dua leg (kandang dan tandang) menghasilkan 2*(n-1) ronde.
func regularSchedule(ids []int) []pairing {
	n := len(ids)
	var out []pairing
	for leg := 0; leg < 2; leg++ {
		rot := append([]int(nil), ids...)
		for r := 0; r < n-1; r++ {
			for i := 0; i < n/2; i++ {
				a, b := rot[i], rot[n-1-i]
				if leg == 1 {
					a, b = b, a
				}
				out = append(out, pairing{round: leg*(n-1) + r + 1, a: a, b: b})
			}
			last := rot[n-1]
			copy(rot[2:], rot[1:n-1])
			rot[1] = last
		}
	}
	return out
}

// standings mengurutkan tim dengan wins, lalu net game wins, lalu nama.
// ponytail: tiebreaker PRD belum ditentukan. Head-to-head belum dipakai.
func standings(teams []Team, matches []Match) []Standing {
	rows := make([]*Standing, 0, len(teams))
	idx := make(map[int]*Standing, len(teams))
	name := make(map[int]string, len(teams))
	for _, t := range teams {
		s := &Standing{TeamID: t.ID}
		idx[t.ID] = s
		name[t.ID] = t.Name
		rows = append(rows, s)
	}
	for _, m := range matches {
		if m.Stage != stageRegular || !m.Completed {
			continue
		}
		a, b := idx[m.TeamA], idx[m.TeamB]
		a.GameWins += m.ScoreA
		a.GameLosses += m.ScoreB
		b.GameWins += m.ScoreB
		b.GameLosses += m.ScoreA
		if m.ScoreA > m.ScoreB {
			a.Wins++
			b.Losses++
		} else {
			b.Wins++
			a.Losses++
		}
	}
	net := func(s *Standing) int { return s.GameWins - s.GameLosses }
	sort.SliceStable(rows, func(i, j int) bool {
		x, y := rows[i], rows[j]
		if x.Wins != y.Wins {
			return x.Wins > y.Wins
		}
		if net(x) != net(y) {
			return net(x) > net(y)
		}
		return name[x.TeamID] < name[y.TeamID]
	})
	out := make([]Standing, len(rows))
	for i, s := range rows {
		s.Rank = i + 1
		out[i] = *s
	}
	return out
}

func rankOf(s []Standing) map[int]int {
	out := make(map[int]int, len(s))
	for _, st := range s {
		out[st.TeamID] = st.Rank
	}
	return out
}

// prevRanks mengembalikan peringkat sebelum ronde regular season terakhir yang sudah dimainkan.
// Nil jika belum ada dua ronde yang punya match selesai, supaya panah posisi tidak menyesatkan.
func prevRanks(teams []Team, matches []Match) map[int]int {
	last := 0
	for _, m := range matches {
		if m.Stage == stageRegular && m.Completed && m.Round > last {
			last = m.Round
		}
	}
	var before []Match
	for _, m := range matches {
		if m.Stage == stageRegular && m.Completed && m.Round < last {
			before = append(before, m)
		}
	}
	if len(before) == 0 {
		return nil
	}
	return rankOf(standings(teams, before))
}

func seedIDs(s []Standing) []int {
	ids := make([]int, 0, playoffTeams)
	for i := 0; i < playoffTeams && i < len(s); i++ {
		ids = append(ids, s[i].TeamID)
	}
	return ids
}

func winsNeeded(bestOf int) int { return bestOf/2 + 1 }

// winProb: peringkat lebih tinggi menang 2 poin persen lebih sering per selisih satu peringkat, dibatasi 30-70%.
// ponytail: model win-rate dari klasemen. Ganti dengan rating tim saat fitur itu ada.
func winProb(rankA, rankB int) float64 {
	return math.Min(0.7, math.Max(0.3, 0.5+float64(rankB-rankA)*0.02))
}

// seriesGames memainkan satu series. Elemen true berarti sisi A menang game itu.
func seriesGames(pA float64, bestOf int, rnd func() float64) []bool {
	need := winsNeeded(bestOf)
	var games []bool
	a, b := 0, 0
	for a < need && b < need {
		win := rnd() < pA
		games = append(games, win)
		if win {
			a++
		} else {
			b++
		}
	}
	return games
}

func countWins(games []bool) (a, b int) {
	for _, g := range games {
		if g {
			a++
		} else {
			b++
		}
	}
	return a, b
}

// validSeries: series selesai tepat di game terakhir, tidak ada game setelah salah satu tim mencapai target.
func validSeries(games []bool, bestOf int) bool {
	if len(games) == 0 {
		return false
	}
	need := winsNeeded(bestOf)
	a, b := 0, 0
	for i, g := range games {
		if g {
			a++
		} else {
			b++
		}
		decided := a == need || b == need
		if decided != (i == len(games)-1) {
			return false
		}
	}
	return true
}

func invert(g []bool) []bool {
	out := make([]bool, len(g))
	for i, v := range g {
		out[i] = !v
	}
	return out
}

func nextUserMatch(ms []Match, uid int) (Match, bool) {
	for _, m := range ms {
		if !m.Completed && m.involves(uid) {
			return m, true
		}
	}
	return Match{}, false
}

func firstOpenPlayoff(ms []Match) (Match, bool) {
	for _, m := range ms {
		if m.Stage != stageRegular && !m.Completed {
			return m, true
		}
	}
	return Match{}, false
}

func allRegularDone(ms []Match) bool {
	for _, m := range ms {
		if m.Stage == stageRegular && !m.Completed {
			return false
		}
	}
	return true
}

func completedBySlot(ms []Match) map[string]Match {
	out := make(map[string]Match)
	for _, m := range ms {
		if m.Slot != "" && m.Completed {
			out[m.Slot] = m
		}
	}
	return out
}

func winnerOf(m Match) int {
	if m.ScoreA > m.ScoreB {
		return m.TeamA
	}
	return m.TeamB
}

func loserOf(m Match) int {
	if m.ScoreA > m.ScoreB {
		return m.TeamB
	}
	return m.TeamA
}

// mSeriesQualifiers: pemenang Upper Final dan pemenang Lower Final. Masing-masing lolos begitu node-nya selesai.
func mSeriesQualifiers(done map[string]Match) []int {
	var ids []int
	for _, slot := range []string{"UF", "LF"} {
		if m, ok := done[slot]; ok {
			ids = append(ids, winnerOf(m))
		}
	}
	return ids
}

func labelFor(m Match) string {
	if m.Stage == stageRegular {
		return fmt.Sprintf("Ronde %d", m.Round)
	}
	for _, n := range bracket {
		if n.slot == m.Slot {
			return n.label
		}
	}
	return m.Slot
}

type source struct {
	seed int    // peringkat regular season, 1-based
	win  string // slot node yang pemenangnya mengisi slot ini
	lose string // slot node yang kalah mengisi slot ini
}

type node struct {
	slot, label, stage string
	bestOf             int
	a, b               source
}

// Urutan node sudah topologis: sumber selalu muncul sebelum node yang memakainya.
// Asumsi slot dari PRD yang belum merinci pemetaan bracket.
var bracket = []node{
	{"PI1", "Play-In 1", "PLAY_IN", 5, source{seed: 3}, source{seed: 6}},
	{"PI2", "Play-In 2", "PLAY_IN", 5, source{seed: 4}, source{seed: 5}},
	{"US1", "Upper Semifinal 1", "UPPER", 5, source{seed: 1}, source{win: "PI2"}},
	{"US2", "Upper Semifinal 2", "UPPER", 5, source{seed: 2}, source{win: "PI1"}},
	{"UF", "Upper Final", "UPPER", 5, source{win: "US1"}, source{win: "US2"}},
	{"LR1", "Lower Round 1", "LOWER", 5, source{lose: "PI1"}, source{lose: "PI2"}},
	{"LR2", "Lower Round 2", "LOWER", 5, source{lose: "US1"}, source{win: "LR1"}},
	{"LR3", "Lower Round 3", "LOWER", 5, source{lose: "US2"}, source{win: "LR2"}},
	{"LF", "Lower Final", "LOWER", 7, source{win: "LR3"}, source{lose: "UF"}},
	{"GF", "Grand Final", "GRAND_FINAL", 7, source{win: "UF"}, source{win: "LF"}},
}

// resolve mengembalikan tim yang mengisi src. ok false jika sumbernya belum selesai.
func resolve(src source, seeds []int, done map[string]Match) (int, bool) {
	if src.seed > 0 {
		if src.seed > len(seeds) {
			return 0, false
		}
		return seeds[src.seed-1], true
	}
	if src.win != "" {
		m, ok := done[src.win]
		return winnerOf(m), ok
	}
	m, ok := done[src.lose]
	return loserOf(m), ok
}
