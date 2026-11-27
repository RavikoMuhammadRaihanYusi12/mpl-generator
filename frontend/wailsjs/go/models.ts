export namespace main {
	
	export class Match {
	    id: number;
	    round: number;
	    stage: string;
	    slot: string;
	    label: string;
	    teamA: number;
	    teamB: number;
	    bestOf: number;
	    scoreA: number;
	    scoreB: number;
	    completed: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Match(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.round = source["round"];
	        this.stage = source["stage"];
	        this.slot = source["slot"];
	        this.label = source["label"];
	        this.teamA = source["teamA"];
	        this.teamB = source["teamB"];
	        this.bestOf = source["bestOf"];
	        this.scoreA = source["scoreA"];
	        this.scoreB = source["scoreB"];
	        this.completed = source["completed"];
	    }
	}
	export class SeasonSummary {
	    number: number;
	    status: string;
	    rank: number;
	    wins: number;
	    losses: number;
	    championName: string;
	    mSeriesQualified: boolean;
	
	    static createFrom(source: any = {}) {
	        return new SeasonSummary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.number = source["number"];
	        this.status = source["status"];
	        this.rank = source["rank"];
	        this.wins = source["wins"];
	        this.losses = source["losses"];
	        this.championName = source["championName"];
	        this.mSeriesQualified = source["mSeriesQualified"];
	    }
	}
	export class Standing {
	    teamId: number;
	    rank: number;
	    prevRank: number;
	    wins: number;
	    losses: number;
	    gameWins: number;
	    gameLosses: number;
	
	    static createFrom(source: any = {}) {
	        return new Standing(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.teamId = source["teamId"];
	        this.rank = source["rank"];
	        this.prevRank = source["prevRank"];
	        this.wins = source["wins"];
	        this.losses = source["losses"];
	        this.gameWins = source["gameWins"];
	        this.gameLosses = source["gameLosses"];
	    }
	}
	export class Team {
	    id: number;
	    name: string;
	    logoUrl: string;
	    isUser: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Team(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.logoUrl = source["logoUrl"];
	        this.isUser = source["isUser"];
	    }
	}
	export class State {
	    phase: string;
	    seasonNumber: number;
	    userId: number;
	    teams: Team[];
	    matches: Match[];
	    standings: Standing[];
	    nextMatchId: number;
	    mSeriesQualified: boolean;
	    mSeriesTeamIds: number[];
	    championId: number;
	
	    static createFrom(source: any = {}) {
	        return new State(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.phase = source["phase"];
	        this.seasonNumber = source["seasonNumber"];
	        this.userId = source["userId"];
	        this.teams = this.convertValues(source["teams"], Team);
	        this.matches = this.convertValues(source["matches"], Match);
	        this.standings = this.convertValues(source["standings"], Standing);
	        this.nextMatchId = source["nextMatchId"];
	        this.mSeriesQualified = source["mSeriesQualified"];
	        this.mSeriesTeamIds = source["mSeriesTeamIds"];
	        this.championId = source["championId"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

