package main

// SeasonSummary merangkum satu season untuk layar riwayat.
// Rank 0 berarti regular season belum selesai.
type SeasonSummary struct {
	Number           int    `json:"number"`
	Status           string `json:"status"`
	Rank             int    `json:"rank"`
	Wins             int    `json:"wins"`
	Losses           int    `json:"losses"`
	ChampionName     string `json:"championName"`
	MSeriesQualified bool   `json:"mSeriesQualified"`
}

// GetSeasonHistory mengembalikan semua season, yang terbaru di depan.
func (a *App) GetSeasonHistory() ([]SeasonSummary, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	return seasonHistory(a.db)
}

func seasonHistory(q querier) ([]SeasonSummary, error) {
	teams, err := loadTeams(q)
	if err != nil {
		return nil, err
	}
	uid := userTeamID(teams)
	names := make(map[int]string, len(teams))
	for _, t := range teams {
		names[t.ID] = t.Name
	}

	rows, err := q.Query(`SELECT id, season_number, status FROM seasons ORDER BY season_number DESC`)
	if err != nil {
		return nil, err
	}
	type seasonRow struct {
		id, number int
		status     string
	}
	var seasons []seasonRow
	for rows.Next() {
		var r seasonRow
		if err := rows.Scan(&r.id, &r.number, &r.status); err != nil {
			rows.Close()
			return nil, err
		}
		seasons = append(seasons, r)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return nil, err
	}
	rows.Close()

	out := make([]SeasonSummary, 0, len(seasons))
	for _, r := range seasons {
		matches, err := loadMatchesFor(q, r.id)
		if err != nil {
			return nil, err
		}
		s := SeasonSummary{Number: r.number, Status: r.status}
		for _, st := range standings(teams, matches) {
			if st.TeamID != uid {
				continue
			}
			s.Wins, s.Losses = st.Wins, st.Losses
			if allRegularDone(matches) {
				s.Rank = st.Rank
			}
		}
		done := completedBySlot(matches)
		if gf, ok := done["GF"]; ok {
			s.ChampionName = names[winnerOf(gf)]
		}
		for _, id := range mSeriesQualifiers(done) {
			if id == uid {
				s.MSeriesQualified = true
			}
		}
		out = append(out, s)
	}
	return out, nil
}
