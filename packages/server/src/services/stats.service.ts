import { participationMinutes } from '../utils/participation';
import { Prisma } from '@prisma/client';
import { date, badRequest, text } from '../utils/validation';

import { prisma } from '../config/prisma';

export interface PlayerStat {
  playerId: string;
  playerName: string;
  position: string;
  dorsal: number | null;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  appearances: number;
  totalMinutes: number;
  avgRating: number | null;
}

export async function getTeamStats(
  teamId: string,
  from?: string | null,
  to?: string | null,
  filters: {
    season?: string;
    opponent?: string;
    formationType?: string;
    participation?: string;
  } = {},
): Promise<PlayerStat[]> {
  // Build date filter for formations
  const dateFilter: Record<string, unknown> = {};
  if (from || to) {
    const matchDateFilter: Record<string, Date> = {};
    if (from) matchDateFilter.gte = date(from);
    if (to) matchDateFilter.lte = new Date(date(to).getTime() + 86400000 - 1);
    if (from && to && from > to) badRequest('La fecha desde debe ser anterior a la fecha hasta');
    dateFilter.matchDate = matchDateFilter;
  }

  // Get all formations for this team (optionally filtered by matchDate)
  const formations = await prisma.formation.findMany({
    where: {
      teamId,
      status: 'PLAYED',
      ...dateFilter,
      ...(filters.season && { season: text(filters.season, 'Temporada', 40) }),
      ...(filters.opponent && {
        opponent: { contains: text(filters.opponent, 'Rival'), mode: 'insensitive' },
      }),
      ...(filters.formationType && {
        formationType: filters.formationType as Prisma.EnumFormationTypeNullableFilter['equals'],
      }),
    },
    include: {
      players: {
        include: {
          player: true,
        },
      },
      events: {
        include: {
          player: true,
        },
      },
      substitutions: true,
    },
  });

  // Build stats per player
  const statsMap = new Map<
    string,
    {
      playerName: string;
      position: string;
      dorsal: number | null;
      goals: number;
      assists: number;
      yellowCards: number;
      redCards: number;
      appearances: number;
      totalMinutes: number;
      ratings: number[];
    }
  >();

  for (const formation of formations) {
    const participation = participationMinutes(
      formation.players,
      formation.substitutions,
      formation.events,
      formation.duration,
    );
    const eligible = new Set(
      formation.players
        .filter(
          (fp) =>
            !filters.participation ||
            (filters.participation === 'STARTER' ? !fp.isSubstitute : fp.isSubstitute),
        )
        .map((fp) => fp.playerId),
    );

    // Process formation players for minutes and match participation
    for (const fp of formation.players) {
      if (!eligible.has(fp.playerId)) continue;
      const existing = statsMap.get(fp.playerId) || {
        playerName: fp.player.name,
        position: fp.player.position,
        dorsal: fp.player.dorsal,
        goals: 0,
        assists: 0,
        yellowCards: 0,
        redCards: 0,
        appearances: 0,
        totalMinutes: 0,
        ratings: [],
      };

      const minutes = participation.get(fp.playerId) ?? 0;

      if (minutes > 0) {
        existing.appearances++;
        existing.totalMinutes += minutes;
      }

      // Track rating if present
      if (fp.rating !== null && fp.rating !== undefined) {
        existing.ratings.push(fp.rating);
      }

      statsMap.set(fp.playerId, existing);
    }

    // Process events for goals, assists, cards
    for (const event of formation.events) {
      if (!eligible.has(event.playerId)) continue;
      const existing = statsMap.get(event.playerId);
      if (!existing) continue;

      switch (event.eventType) {
        case 'GOAL':
          existing.goals++;
          break;
        case 'ASSIST':
          existing.assists++;
          break;
        case 'YELLOW_CARD':
          existing.yellowCards++;
          break;
        case 'RED_CARD':
          existing.redCards++;
          break;
        // SUB_IN/SUB_OUT kept in enum for backwards compat, not counted
      }
    }
  }

  return Array.from(statsMap.entries()).map(([playerId, stats]) => ({
    playerId,
    playerName: stats.playerName,
    position: stats.position,
    dorsal: stats.dorsal,
    goals: stats.goals,
    assists: stats.assists,
    yellowCards: stats.yellowCards,
    redCards: stats.redCards,
    appearances: stats.appearances,
    totalMinutes: stats.totalMinutes,
    avgRating:
      stats.ratings.length > 0
        ? Math.round((stats.ratings.reduce((a, b) => a + b, 0) / stats.ratings.length) * 10) / 10
        : null,
  }));
}
