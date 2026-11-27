package main

import (
	"path/filepath"
	"testing"
)

func TestRegularSchedule(t *testing.T) {
	ps := regularSchedule([]int{1, 2, 3, 4, 5, 6, 7, 8})
	if len(ps) != 56 {
		t.Fatalf("jumlah match %d, want 56", len(ps))
	}
	pairs := map[[2]int]int{}
	for _, p := range ps {
		lo, hi := p.a, p.b
		if lo > hi {
			lo, hi = hi, lo
		}
		pairs[[2]int{lo, hi}]++
	}
	if len(pairs) != 28 {
		t.Fatalf("pasangan unik %d, want 28", len(pairs))
	}
	for k, n := range pairs {
		if n != 2 {
			t.Fatalf("pasangan %v dimainkan %d kali, want 2", k, n)
		}
	}
}

func TestValidSeries(t *testing.T) {
	cases := []struct {
		name  string
		games []bool
		bo    int
		want  bool
	}{
		{"bo3 2-0", []bool{true, true}, 3, true},
		{"bo3 2-1", []bool{true, false, true}, 3, true},
		{"bo3 belum selesai", []bool{true}, 3, false},
		{"bo3 game ekstra", []bool{true, true, true}, 3, false},
		{"kosong", nil, 3, false},
		{"bo5 game ekstra", []bool{true, true, true, true}, 5, false},
		{"bo5 3-2", []bool{true, true, false, false, true}, 5, true},
	}
	for _, c := range cases {
		if got := validSeries(c.games, c.bo); got != c.want {
			t.Errorf("%s: got %v, want %v", c.name, got, c.want)
		}
	}
}

func TestBracketOrder(t *testing.T) {
	seen := map[string]bool{}
	for _, n := range bracket {
		for _, s := range []source{n.a, n.b} {
			if s.seed != 0 {
				continue
			}
			ref := s.win
			if ref == "" {
				ref = s.lose
			}
			if !seen[ref] {
				t.Fatalf("node %s memakai %s sebelum dimainkan", n.slot, ref)
			}
		}
		seen[n.slot] = true
	}
}

func userWinGames(st State) []bool {
	for _, m := range st.Matches {
		if m.ID == st.NextMatchID {
			g := make([]bool, winsNeeded(m.BestOf))
			for i := range g {
				g[i] = true
			}
			return g
		}
	}
	return nil
}

// TestRoster mengecek aturan roster: tepat 8 tim, tim user tidak bisa dihapus, dan roster terkunci setelah start.
func TestRoster(t *testing.T) {
	db, err := openDB(filepath.Join(t.TempDir(), "roster.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	app := &App{db: db}

	st, err := app.CreateTeam("Garuda", "")
	if err != nil {
		t.Fatal(err)
	}
	if st.Phase != "NONE" || len(st.Teams) != 8 || len(st.Matches) != 0 {
		t.Fatalf("setelah create: phase %s, tim %d, match %d", st.Phase, len(st.Teams), len(st.Matches))
	}
	for _, tm := range st.Teams[1:] {
		if tm.LogoURL == "" {
			t.Fatalf("tim preset %s tanpa logo", tm.Name)
		}
	}
	if _, err := app.CreateTeam("Dua", ""); err == nil {
		t.Fatal("CreateTeam kedua harus ditolak")
	}
	if _, err := app.AddTeam("Kembar", ""); err == nil {
		t.Fatal("tambah tim saat roster penuh harus ditolak")
	}
	if _, err := app.DeleteTeam(st.UserID); err == nil {
		t.Fatal("tim user tidak boleh dihapus")
	}
	if _, err := app.UpdateTeam(9999, "Hantu", ""); err == nil {
		t.Fatal("edit tim yang tidak ada harus ditolak")
	}

	last := st.Teams[len(st.Teams)-1].ID
	if _, err := app.DeleteTeam(last); err != nil {
		t.Fatal(err)
	}
	if _, err := app.StartSeason(); err == nil {
		t.Fatal("season dengan 7 tim harus ditolak")
	}
	if _, err := app.AddTeam("Dengan Logo", "data:text/plain;base64,AAAA"); err == nil {
		t.Fatal("logo bukan gambar harus ditolak")
	}
	if _, err := app.AddTeam("Pengganti", ""); err != nil {
		t.Fatal(err)
	}

	st, err = app.StartSeason()
	if err != nil {
		t.Fatal(err)
	}
	if st.Phase != "REGULAR" || len(st.Teams) != 8 || len(st.Matches) != 56 {
		t.Fatalf("setelah start: phase %s, tim %d, match %d", st.Phase, len(st.Teams), len(st.Matches))
	}
	if _, err := app.AddTeam("Terlambat", ""); err == nil {
		t.Fatal("tambah tim setelah season dimulai harus ditolak")
	}
	if _, err := app.DeleteTeam(st.Teams[2].ID); err == nil {
		t.Fatal("hapus tim setelah season dimulai harus ditolak")
	}
	if _, err := app.StartSeason(); err == nil {
		t.Fatal("StartSeason kedua harus ditolak")
	}

	// Edit nama tetap boleh saat season berjalan.
	st, err = app.UpdateTeam(st.UserID, "Garuda Baru", "")
	if err != nil {
		t.Fatal(err)
	}
	if st.Teams[0].Name != "Garuda Baru" || st.Phase != "REGULAR" {
		t.Fatalf("edit nama saat season berjalan gagal: %+v", st.Teams[0])
	}
}

// TestSeasonFlow menjalankan satu season penuh lewat binding dengan DB sungguhan.
func TestSeasonFlow(t *testing.T) {
	db, err := openDB(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	app := &App{db: db}

	if _, err := app.CreateTeam("Garuda", ""); err != nil {
		t.Fatal(err)
	}
	st, err := app.StartSeason()
	if err != nil {
		t.Fatal(err)
	}

	st, err = app.SimulateRegularUntil(14)
	if err != nil {
		t.Fatal(err)
	}
	for i := 0; st.Phase == "REGULAR" && i < 100; i++ {
		if st, err = app.SubmitMatch(st.NextMatchID, userWinGames(st)); err != nil {
			t.Fatal(err)
		}
	}
	if st.Phase != "PLAYOFFS" {
		t.Fatalf("fase %s, want PLAYOFFS", st.Phase)
	}

	for i := 0; st.Phase != "FINISHED" && i < 50; i++ {
		if st, err = app.AdvancePlayoffs(); err != nil {
			t.Fatal(err)
		}
		if st.NextMatchID != 0 {
			if st, err = app.SubmitMatch(st.NextMatchID, userWinGames(st)); err != nil {
				t.Fatal(err)
			}
		}
	}
	if st.Phase != "FINISHED" {
		t.Fatalf("fase %s, want FINISHED", st.Phase)
	}
	if st.ChampionID == 0 {
		t.Fatal("tidak ada juara")
	}
	playoff := 0
	for _, m := range st.Matches {
		if m.Stage != stageRegular {
			playoff++
		}
	}
	if playoff != len(bracket) {
		t.Fatalf("match playoff %d, want %d", playoff, len(bracket))
	}
	if !st.MSeriesQualified {
		t.Fatal("user menang semua series, harus lolos M-Series")
	}

	if len(st.MSeriesTeamIDs) != 2 {
		t.Fatalf("tim M-Series %v, want 2 tim", st.MSeriesTeamIDs)
	}
	qualified := st.MSeriesQualified
	if _, err := app.SimulateRegularUntil(1); err == nil {
		t.Fatal("aksi regular season harus ditolak saat FINISHED")
	}
	st, err = app.NextSeason()
	if err != nil {
		t.Fatal(err)
	}
	if st.Phase != "REGULAR" || st.SeasonNumber != 2 || len(st.Matches) != 56 {
		t.Fatalf("season 2: phase %s, nomor %d, match %d", st.Phase, st.SeasonNumber, len(st.Matches))
	}
	for _, s := range st.Standings {
		if s.Wins != 0 || s.GameWins != 0 {
			t.Fatalf("klasemen season 2 belum nol: tim %d", s.TeamID)
		}
	}
	if _, err := app.NextSeason(); err == nil {
		t.Fatal("NextSeason harus ditolak saat REGULAR")
	}
	var legacy int
	if err := db.QueryRow(`SELECT COUNT(*) FROM matches WHERE season_id = 1`).Scan(&legacy); err != nil {
		t.Fatal(err)
	}
	if legacy != 56+len(bracket) {
		t.Fatalf("data season 1 hilang: %d match, want %d", legacy, 56+len(bracket))
	}

	hist, err := app.GetSeasonHistory()
	if err != nil {
		t.Fatal(err)
	}
	if len(hist) != 2 || hist[0].Number != 2 || hist[1].Number != 1 {
		t.Fatalf("urutan riwayat salah: %+v", hist)
	}
	if h := hist[1]; h.Status != "FINISHED" || h.Wins+h.Losses != 14 || h.Rank == 0 || h.ChampionName == "" || h.MSeriesQualified != qualified {
		t.Fatalf("ringkasan season 1 salah: %+v", h)
	}
	if h := hist[0]; h.Wins != 0 || h.Losses != 0 || h.Rank != 0 {
		t.Fatalf("season 2 belum main, ringkasan harus kosong: %+v", h)
	}
}
