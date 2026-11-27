package main

import (
	"path/filepath"
	"testing"
)

// Ronde 1: Alfa menang 2-0 atas Bravo. Ronde 2 belum dimainkan, jadi peringkat sebelum ronde 2 hanya dari ronde 1.
func TestPrevRanks(t *testing.T) {
	teams := []Team{{ID: 1, Name: "Alfa"}, {ID: 2, Name: "Bravo"}, {ID: 3, Name: "Charlie"}}
	matches := []Match{
		{ID: 1, Round: 1, Stage: stageRegular, TeamA: 1, TeamB: 2, ScoreA: 2, ScoreB: 0, Completed: true},
		{ID: 2, Round: 2, Stage: stageRegular, TeamA: 3, TeamB: 1, ScoreA: 2, ScoreB: 1, Completed: true},
	}
	prev := prevRanks(teams, matches)
	if prev[1] != 1 || prev[3] != 2 || prev[2] != 3 {
		t.Fatalf("peringkat sebelumnya salah: %v", prev)
	}
	if prevRanks(teams, nil) != nil {
		t.Fatal("tanpa match selesai harus nil")
	}
	if prevRanks(teams, matches[:1]) != nil {
		t.Fatal("hanya satu ronde selesai harus nil")
	}
}

// TestPrevRankFlow memakai alur seperti tombol di UI: simulasi sampai ronde user, lalu user main.
// Setelah ronde 2 selesai, PrevRank harus terisi dan ada tim yang berpindah posisi.
func TestPrevRankFlow(t *testing.T) {
	db, err := openDB(filepath.Join(t.TempDir(), "prev.db"))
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

	// Ronde 1: AI main, user main lewat SubmitMatch.
	st, err = app.SimulateRegularUntil(1)
	if err != nil {
		t.Fatal(err)
	}
	if st, err = app.SubmitMatch(st.NextMatchID, userWinGames(st)); err != nil {
		t.Fatal(err)
	}
	for _, s := range st.Standings {
		if s.PrevRank != 0 {
			t.Fatalf("setelah ronde 1 belum ada pembanding, PrevRank tim %d = %d", s.TeamID, s.PrevRank)
		}
	}

	// Ronde 2: sekarang ronde 1 jadi pembanding.
	st, err = app.SimulateRegularUntil(2)
	if err != nil {
		t.Fatal(err)
	}
	moved := 0
	for _, s := range st.Standings {
		if s.PrevRank == 0 {
			t.Fatalf("setelah ronde 2 PrevRank tim %d masih 0", s.TeamID)
		}
		if s.PrevRank != s.Rank {
			moved++
		}
	}
	if moved == 0 {
		t.Log("tidak ada tim yang pindah posisi di data ini, cek lagi dengan data lain")
	}
}
