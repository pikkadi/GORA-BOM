
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

function makeToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

async function hashToken(token: string) {
  const data = new TextEncoder().encode(token);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

function makeRoomCode() {
  const bytes = crypto.getRandomValues(new Uint32Array(1));
  return String(bytes[0] % 1000000).padStart(6, "0");
}

export default {
  fetch: withSupabase(
    { auth: ["publishable"] },
    async (req, ctx) => {
      if (req.method !== "POST") {
        return json({ error: "POST isteği gerekli." }, 405);
      }

      const db = ctx.supabaseAdmin;

      try {
        const body = await req.json();
        const action = body.action;

        // ODA OLUŞTUR
        if (action === "create_room") {
          const name = String(body.name ?? "").trim();
          const category = String(body.category ?? "Karışık").trim();
          const totalRounds = Number(body.total_rounds ?? 5);

          if (name.length < 2 || name.length > 20) {
            return json({ error: "İsim 2-20 karakter olmalı." }, 400);
          }

          if (category.length < 1 || category.length > 40) {
            return json({ error: "Kategori geçersiz." }, 400);
          }

          if (![1, 3, 5, 10].includes(totalRounds)) {
            return json({ error: "Tur sayısı geçersiz." }, 400);
          }

          const playerId = crypto.randomUUID();
          let room: any = null;

          for (let attempt = 0; attempt < 5; attempt++) {
            const result = await db
              .from("rooms")
              .insert({
                room_code: makeRoomCode(),
                host_player_id: playerId,
                category,
                total_rounds: totalRounds,
                current_round: 1,
                status: "waiting",
              })
              .select()
              .single();

            if (!result.error) {
              room = result.data;
              break;
            }

            if (result.error.code !== "23505") {
              throw result.error;
            }
          }

          if (!room) {
            return json({ error: "Oda kodu oluşturulamadı." }, 500);
          }

          const playerResult = await db.from("players").insert({
            id: playerId,
            room_id: room.id,
            player_name: name,
            is_host: true,
            score: 0,
          });

          if (playerResult.error) {
            await db.from("rooms").delete().eq("id", room.id);
            throw playerResult.error;
          }

          const token = makeToken();
          const tokenHash = await hashToken(token);

          const sessionResult = await db.from("game_sessions").insert({
            token_hash: tokenHash,
            player_id: playerId,
            room_id: room.id,
          });

          if (sessionResult.error) {
            await db.from("players").delete().eq("id", playerId);
            await db.from("rooms").delete().eq("id", room.id);
            throw sessionResult.error;
          }

          return json({
            success: true,
            room_id: room.id,
            room_code: room.room_code,
            player_id: playerId,
            player_token: token,
            player_name: name,
            category,
            total_rounds: totalRounds,
          });
        }

        // ODAYA KATIL
        if (action === "join_room") {
          const name = String(body.name ?? "").trim();
          const roomCode = String(body.room_code ?? "").trim();

          if (name.length < 2 || name.length > 20) {
            return json({ error: "İsim 2-20 karakter olmalı." }, 400);
          }

          if (!/^\d{6}$/.test(roomCode)) {
            return json({ error: "Oda kodu 6 rakam olmalı." }, 400);
          }

          const roomResult = await db
            .from("rooms")
            .select("id, room_code, category, total_rounds, status, host_player_id, current_round")
            .eq("room_code", roomCode)
            .maybeSingle();

          if (roomResult.error) throw roomResult.error;

          const room = roomResult.data;

          if (!room || room.status !== "waiting") {
            return json({
              error: "Oda bulunamadı veya oyun başlamış.",
            }, 404);
          }

          const playerId = crypto.randomUUID();

          const playerResult = await db.from("players").insert({
            id: playerId,
            room_id: room.id,
            player_name: name,
            is_host: false,
            score: 0,
          });

          if (playerResult.error) throw playerResult.error;

          const token = makeToken();
          const tokenHash = await hashToken(token);

          const sessionResult = await db.from("game_sessions").insert({
            token_hash: tokenHash,
            player_id: playerId,
            room_id: room.id,
          });

          if (sessionResult.error) {
            await db.from("players").delete().eq("id", playerId);
            throw sessionResult.error;
          }

          return json({
            success: true,
            room_id: room.id,
            room_code: room.room_code,
            player_id: playerId,
            player_token: token,
            player_name: name,
            category: room.category,
            total_rounds: room.total_rounds,
          });
        }

        // ODA BİLGİLERİNİ VE OYUNCULARI GETİR
        if (action === "get_room") {
          const playerToken = String(body.player_token ?? "");

          if (!playerToken || playerToken.length !== 64) {
            return json({ error: "Geçersiz oyuncu oturumu." }, 401);
          }

          const tokenHash = await hashToken(playerToken);

          const sessionResult = await db
            .from("game_sessions")
            .select("player_id, room_id")
            .eq("token_hash", tokenHash)
            .gt("expires_at", new Date().toISOString())
            .maybeSingle();

          if (sessionResult.error) throw sessionResult.error;

          if (!sessionResult.data) {
            return json({
              error: "Oturum bulunamadı veya süresi dolmuş.",
            }, 401);
          }

          const roomResult = await db
            .from("rooms")
            .select("id, room_code, category, total_rounds, current_round, status, host_player_id")
            .eq("id", sessionResult.data.room_id)
            .single();

          if (roomResult.error) throw roomResult.error;

          const playersResult = await db
            .from("players")
            .select("id, player_name, is_host, score, joined_at")
            .eq("room_id", sessionResult.data.room_id)
            .order("joined_at", { ascending: true });

          if (playersResult.error) throw playersResult.error;

          return json({
            success: true,
            room: roomResult.data,
            players: playersResult.data,
            current_player_id: sessionResult.data.player_id,
          });
        }

        // OYUNU BAŞLAT
        if (action === "start_game") {
          const playerToken = String(body.player_token ?? "");

          if (playerToken.length !== 64) {
            return json({ error: "Geçersiz oyuncu oturumu." }, 401);
          }

          const tokenHash = await hashToken(playerToken);

          const sessionResult = await db
            .from("game_sessions")
            .select("player_id, room_id")
            .eq("token_hash", tokenHash)
            .gt("expires_at", new Date().toISOString())
            .maybeSingle();

          if (sessionResult.error) throw sessionResult.error;

          if (!sessionResult.data) {
            return json({ error: "Oyuncu oturumu bulunamadı." }, 401);
          }

          const roomResult = await db
            .from("rooms")
            .select("id, status, host_player_id")
            .eq("id", sessionResult.data.room_id)
            .single();

          if (roomResult.error) throw roomResult.error;

          const room = roomResult.data;

          if (sessionResult.data.player_id !== room.host_player_id) {
            return json({
              error: "Oyunu yalnızca oda yöneticisi başlatabilir."
            }, 403);
          }

          if (room.status !== "waiting") {
            return json({ error: "Oyun zaten başlamış." }, 400);
          }

          const playersResult = await db
            .from("players")
            .select("id")
            .eq("room_id", room.id);

          if (playersResult.error) throw playersResult.error;

          const players = playersResult.data || [];

          if (players.length < 3) {
            return json({
              error: "Oyunu başlatmak için en az 3 oyuncu gerekli."
            }, 400);
          }

          const shuffledPlayers = [...players]
            .sort(() => Math.random() - 0.5);

          const updateResult = await db
            .from("rooms")
            .update({
              status: "playing",
              game_state: {
                phase: "round_start",
                current_round: 1,
                player_order: shuffledPlayers.map((p) => p.id)
              }
            })
            .eq("id", room.id)
            .eq("status", "waiting")
            .select("id")
            .maybeSingle();

          if (updateResult.error) throw updateResult.error;

          if (!updateResult.data) {
            return json({ error: "Oyun zaten başlatılmış." }, 400);
          }

          return json({
            success: true,
            message: "Oyun başlatıldı!",
            player_count: players.length
          });
        }

        return json({ error: "Geçersiz işlem." }, 400);

      } catch (error) {
        console.error("GORA BOM error:", error);
        return json({
          error: "İşlem tamamlanamadı. Tekrar dene.",
        }, 500);
      }
    }
  ),
};
