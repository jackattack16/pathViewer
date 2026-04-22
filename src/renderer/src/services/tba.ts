import { TBATeam } from '../models';

export async function fetchEventTeams(eventCode: string, apiKey: string): Promise<TBATeam[]> {
  if (!apiKey || !eventCode) return [];
  
  const url = `https://www.thebluealliance.com/api/v3/event/${eventCode}/teams`;
  try {
    const response = await fetch(url, {
      headers: {
        'X-TBA-Auth-Key': apiKey,
        'accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`TBA API Error: ${response.statusText}`);
    }

    const teams: TBATeam[] = await response.json();
    return teams.sort((a, b) => a.team_number - b.team_number);
  } catch (err) {
    console.error('Failed to fetch TBA teams:', err);
    throw err;
  }
}
