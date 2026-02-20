import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { IPlaceBetRequest, ICashoutRequest } from '../models/game.models';

const SESSION_TOKEN =
  '9c2123c5153242328ca14c83662521ded8b6c8f293184f1dad687da9ccd25bd8';

const API_BASE = 'https://rlgl-dev.bluecroco.com/api/1.0/crash-games';

@Injectable({ providedIn: 'root' })
export class GameApiService {
  constructor(private http: HttpClient) {}

  private get headers(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${SESSION_TOKEN}`,
      'Content-Type': 'application/json',
    });
  }

  placeBet(body: IPlaceBetRequest): Observable<any> {
    return this.http.post(
      `${API_BASE}/request-place-bet`,
      body,
      { headers: this.headers }
    );
  }

  cashoutBet(body: ICashoutRequest): Observable<any> {
    return this.http.post(
      `${API_BASE}/request-cashout-bet`,
      body,
      { headers: this.headers }
    );
  }
}