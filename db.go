package main

import (
	"database/sql"
	"fmt"
)

// Skema sesuai PRD bagian 5. Ditambah kolom yang dibutuhkan frontend:
// season_id di teams untuk multi-season, dan kolom skor per game lewat tabel games.
const schema = `
CREATE TABLE IF NOT EXISTS teams (
	id       INTEGER PRIMARY KEY,
	name     TEXT NOT NULL,
	logo_url TEXT,
	is_user  BOOLEAN NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS seasons (
	id            INTEGER PRIMARY KEY,
	season_number INTEGER NOT NULL,
	status        TEXT NOT NULL CHECK (status IN ('REGULAR', 'PLAYOFFS', 'FINISHED'))
);

CREATE TABLE IF NOT EXISTS matches (
	id           INTEGER PRIMARY KEY,
	season_id    INTEGER NOT NULL REFERENCES seasons(id),
	round        INTEGER NOT NULL,
	stage        TEXT NOT NULL CHECK (stage IN ('REGULAR', 'PLAY_IN', 'UPPER', 'LOWER', 'GRAND_FINAL')),
	bracket_slot TEXT,
	team_a_id    INTEGER NOT NULL REFERENCES teams(id),
	team_b_id    INTEGER NOT NULL REFERENCES teams(id),
	best_of      INTEGER NOT NULL,
	score_a      INTEGER,
	score_b      INTEGER,
	winner_id    INTEGER REFERENCES teams(id),
	is_completed BOOLEAN NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS games (
	match_id INTEGER NOT NULL REFERENCES matches(id),
	game_no  INTEGER NOT NULL,
	winner_id INTEGER NOT NULL REFERENCES teams(id),
	PRIMARY KEY (match_id, game_no)
);
`

func openDB(path string) (*sql.DB, error) {
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, err
	}
	// SQLite lokal: satu koneksi cukup dan menghindari SQLITE_BUSY.
	db.SetMaxOpenConns(1)
	if _, err := db.Exec("PRAGMA foreign_keys = ON"); err != nil {
		db.Close()
		return nil, fmt.Errorf("aktifkan foreign_keys: %w", err)
	}
	if _, err := db.Exec(schema); err != nil {
		db.Close()
		return nil, fmt.Errorf("buat skema: %w", err)
	}
	return db, nil
}
