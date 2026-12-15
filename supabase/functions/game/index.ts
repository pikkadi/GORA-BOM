
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

function makeToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashToken(token: string) {
  const data = new TextEncoder().encode(token);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

function makeRoomCode() {
  const bytes = crypto.getRandomValues(new Uint32Array(1));
  return String(bytes[0] % 1000000).padStart(6, "0");
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const cardCategories: Record<string, { name: string; visual: string }[]> = {
  "meyveler": [
    { name: "Elma", visual: "🍎" },
    { name: "Muz", visual: "🍌" },
    { name: "Çilek", visual: "🍓" },
    { name: "Üzüm", visual: "🍇" },
    { name: "Karpuz", visual: "🍉" },
    { name: "Portakal", visual: "🍊" },
    { name: "Kiraz", visual: "🍒" },
    { name: "Ananas", visual: "🍍" },
    { name: "Şeftali", visual: "🍑" },
    { name: "Armut", visual: "🍐" },
    { name: "Kivi", visual: "🥝" },
    { name: "Limon", visual: "🍋" },
  ],
  "yiyecekler": [
    { name: "Hamburger", visual: "🍔" },
    { name: "Pizza", visual: "🍕" },
    { name: "Patates", visual: "🍟" },
    { name: "Dondurma", visual: "🍦" },
    { name: "Pasta", visual: "🍰" },
    { name: "Simit", visual: "🥯" },
    { name: "Sushi", visual: "🍣" },
    { name: "Taco", visual: "🌮" },
    { name: "Kurabiye", visual: "🍪" },
    { name: "Çikolata", visual: "🍫" },
    { name: "Döner", visual: "🥙" },
    { name: "Patlamış mısır", visual: "🍿" },
  ],
  "renkler": [
    { name: "Kırmızı", visual: "🟥" },
    { name: "Mavi", visual: "🟦" },
    { name: "Yeşil", visual: "🟩" },
    { name: "Sarı", visual: "🟨" },
    { name: "Mor", visual: "🟪" },
    { name: "Turuncu", visual: "🟧" },
    { name: "Siyah", visual: "⬛" },
    { name: "Beyaz", visual: "⬜" },
    { name: "Kahverengi", visual: "🟫" },
    { name: "Pembe", visual: "💗" },
  ],
  "oyun türleri": [
    { name: "Aksiyon", visual: "⚔️" },
    { name: "Macera", visual: "🗺️" },
    { name: "Korku", visual: "👻" },
    { name: "Yarış", visual: "🏎️" },
    { name: "Spor", visual: "⚽" },
    { name: "Strateji", visual: "♟️" },
    { name: "Bulmaca", visual: "🧩" },
    { name: "Simülasyon", visual: "🎮" },
    { name: "Hayatta kalma", visual: "🏕️" },
    { name: "Rol yapma", visual: "🧙" },
  ],
};

function getCardsForCategory(category: string) {
  const key = category.trim().toLocaleLowerCase("tr-TR");

  if (key === "karışık" || key === "karisik") {
    return Object.values(cardCategories).flat();
  }

  return cardCategories[key] ?? cardCategories["meyveler"];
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
            const result = await db.from("rooms").insert({
              room_code: makeRoomCode(),
              host_player_id: playerId,
              category,
              total_rounds: totalRounds,
              current_round: 1,
              status: "waiting",
            }).select().single();

            if (!result.error) {
              room = result.data;
              break;
            }

            if (result.error.code !== "23505") throw result.error;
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

        if (action === "join_room") {
          const name = String(body.name ?? "").trim();
          const roomCode = String(body.room_code ?? "").trim();

          if (name.length < 2 || name.length > 20) {
            return json({ error: "İsim 2-20 karakter olmalı." }, 400);
          }

          if (!/^\d{6}$/.test(roomCode)) {
            return json({ error: "Oda kodu 6 rakam olmalı." }, 400);
          }

          const roomResult = await db.from("rooms")
            .select("id, room_code, category, total_rounds, status")
            .eq("room_code", roomCode)
            .maybeSingle();

          if (roomResult.error) throw roomResult.error;

          const room = roomResult.data;

          if (!room || room.status !== "waiting") {
            return json({ error: "Oda bulunamadı veya oyun başlamış." }, 404);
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

        if (action === "get_room") {
          const playerToken = String(body.player_token ?? "");

          if (playerToken.length !== 64) {
            return json({ error: "Geçersiz oyuncu oturumu." }, 401);
          }

          const tokenHash = await hashToken(playerToken);

          const sessionResult = await db.from("game_sessions")
            .select("player_id, room_id")
            .eq("token_hash", tokenHash)
            .gt("expires_at", new Date().toISOString())
            .maybeSingle();

          if (sessionResult.error) throw sessionResult.error;

          if (!sessionResult.data) {
            return json({ error: "Oturum bulunamadı veya süresi dolmuş." }, 401);
          }

          const roomResult = await db.from("rooms")
            .select("id, room_code, category, total_rounds, current_round, status, host_player_id, game_state")
            .eq("id", sessionResult.data.room_id)
            .single();

          if (roomResult.error) throw roomResult.error;

          const playersResult = await db.from("players")
            .select("id, player_name, is_host, score, joined_at")
            .eq("room_id", sessionResult.data.room_id)
            .order("joined_at", { ascending: true });

          if (playersResult.error) throw playersResult.error;

          const handResult = await db.from("player_hands")
            .select("cards, is_eliminated")
            .eq("player_id", sessionResult.data.player_id)
            .maybeSingle();

          if (handResult.error) throw handResult.error;

          return json({
            success: true,
            room: roomResult.data,
            players: playersResult.data,
            current_player_id: sessionResult.data.player_id,
            hand: handResult.data?.cards ?? [],
            is_eliminated: handResult.data?.is_eliminated ?? false,
          });
        }

        if (action === "start_game") {
          const playerToken = String(body.player_token ?? "");

          if (playerToken.length !== 64) {
            return json({ error: "Geçersiz oyuncu oturumu." }, 401);
          }

          const tokenHash = await hashToken(playerToken);

          const sessionResult = await db.from("game_sessions")
            .select("player_id, room_id")
            .eq("token_hash", tokenHash)
            .gt("expires_at", new Date().toISOString())
            .maybeSingle();

          if (sessionResult.error) throw sessionResult.error;

          if (!sessionResult.data) {
            return json({ error: "Oyuncu oturumu bulunamadı." }, 401);
          }

          const roomResult = await db.from("rooms")
            .select("id, status, host_player_id, category")
            .eq("id", sessionResult.data.room_id)
            .single();

          if (roomResult.error) throw roomResult.error;

          const room = roomResult.data;

          if (sessionResult.data.player_id !== room.host_player_id) {
            return json({ error: "Oyunu yalnızca oda yöneticisi başlatabilir." }, 403);
          }

          if (room.status !== "waiting") {
            return json({ error: "Oyun zaten başlamış." }, 400);
          }

          const playersResult = await db.from("players")
            .select("id")
            .eq("room_id", room.id);

          if (playersResult.error) throw playersResult.error;

          const players = playersResult.data ?? [];

          if (players.length < 3) {
            return json({ error: "Oyunu başlatmak için en az 3 oyuncu gerekli." }, 400);
          }

          const availableCards = getCardsForCategory(room.category);

          if (availableCards.length < players.length) {
            return json({ error: "Bu kategori için yeterli kart yok." }, 400);
          }

          const selectedCards = shuffle(availableCards).slice(0, players.length);
          const deck: { id: string; name: string; visual: string }[] = [];

          for (const card of selectedCards) {
            for (let i = 0; i < players.length; i++) {
              deck.push({
                id: crypto.randomUUID(),
                name: card.name,
                visual: card.visual,
              });
            }
          }

          const shuffledDeck = shuffle(deck);
          const shuffledPlayers = shuffle(players);

          const hands = shuffledPlayers.map((player, index) => ({
            player_id: player.id,
            room_id: room.id,
            cards: shuffledDeck.slice(
              index * players.length,
              (index + 1) * players.length
            ),
            is_eliminated: false,
          }));

          const deleteResult = await db.from("player_hands")
            .delete()
            .eq("room_id", room.id);

          if (deleteResult.error) throw deleteResult.error;

          const handInsertResult = await db.from("player_hands").insert(hands);

          if (handInsertResult.error) throw handInsertResult.error;

          const updateResult = await db.from("rooms").update({
            status: "playing",
            current_round: 1,
            game_state: {
              phase: "round_start",
              current_round: 1,
              player_order: shuffledPlayers.map((p) => p.id),
              current_turn: 0,
              category: room.category,
            },
          })
            .eq("id", room.id)
            .eq("status", "waiting")
            .select("id")
            .maybeSingle();

          if (updateResult.error) throw updateResult.error;

          if (!updateResult.data) {
            await db.from("player_hands").delete().eq("room_id", room.id);
            return json({ error: "Oyun zaten başlatılmış." }, 400);
          }

          return json({
            success: true,
            message: "Kartlar dağıtıldı, oyun başladı!",
            player_count: players.length,
            cards_per_player: players.length,
          });
        }

        // Odadan ayrılma
        if (action === "leave_room") {
          const playerToken = String(body.player_token ?? "");

          if (playerToken.length !== 64) {
            return json({ error: "Geçersiz oyuncu oturumu." }, 401);
          }

          const tokenHash = await hashToken(playerToken);

          const sessionResult = await db.from("game_sessions")
            .select("player_id, room_id")
            .eq("token_hash", tokenHash)
            .gt("expires_at", new Date().toISOString())
            .maybeSingle();

          if (sessionResult.error) throw sessionResult.error;

          if (!sessionResult.data) {
            return json({ error: "Oyuncu oturumu bulunamadı." }, 401);
          }

          const playerId = sessionResult.data.player_id;
          const roomId = sessionResult.data.room_id;

          const roomResult = await db.from("rooms")
            .select("host_player_id")
            .eq("id", roomId)
            .single();

          if (roomResult.error) throw roomResult.error;

          // Yönetici ayrılırsa oda kapanır.
          if (roomResult.data.host_player_id === playerId) {
            const closeResult = await db.from("rooms")
              .update({ status: "closed" })
              .eq("id", roomId);

            if (closeResult.error) throw closeResult.error;

            return json({
              success: true,
              room_closed: true,
              message: "Yönetici ayrıldı. Oda kapatıldı.",
            });
          }

          // Normal oyuncu yalnızca kendisi ayrılır.
          const sessionDelete = await db.from("game_sessions")
            .delete()
            .eq("token_hash", tokenHash);

          if (sessionDelete.error) throw sessionDelete.error;

          const handDelete = await db.from("player_hands")
            .delete()
            .eq("player_id", playerId);

          if (handDelete.error) throw handDelete.error;

          const playerDelete = await db.from("players")
            .delete()
            .eq("id", playerId);

          if (playerDelete.error) throw playerDelete.error;

          return json({
            success: true,
            room_closed: false,
            message: "Odadan ayrıldın.",
          });
        }

        // Kart seçip pas gönderme
        if (action === "submit_pass") {
          const playerToken = String(body.player_token ?? "");
          const cardId = String(body.card_id ?? "").trim();

          if (playerToken.length !== 64) {
            return json({ error: "Geçersiz oyuncu oturumu." }, 401);
          }

          if (!cardId || cardId.length > 100) {
            return json({ error: "Gönderilecek kart seçilmedi." }, 400);
          }

          const tokenHash = await hashToken(playerToken);

          const sessionResult = await db.from("game_sessions")
            .select("player_id, room_id")
            .eq("token_hash", tokenHash)
            .gt("expires_at", new Date().toISOString())
            .maybeSingle();

          if (sessionResult.error) throw sessionResult.error;

          if (!sessionResult.data) {
            return json({ error: "Oyuncu oturumu bulunamadı." }, 401);
          }

          const roomResult = await db.from("rooms")
            .select("id, status")
            .eq("id", sessionResult.data.room_id)
            .single();

          if (roomResult.error) throw roomResult.error;

          if (roomResult.data.status !== "playing") {
            return json({ error: "Oyun şu anda devam etmiyor." }, 400);
          }

          const passResult = await db.rpc("submit_card_pass", {
            p_room_id: sessionResult.data.room_id,
            p_player_id: sessionResult.data.player_id,
            p_card_id: cardId,
          });

          if (passResult.error) {
            console.error("Kart paslama hatası:", passResult.error);
            return json({
              error: passResult.error.message || "Kart gönderilemedi.",
            }, 400);
          }

          return json({
            success: true,
            message: "Kartın gönderildi!",
            result: passResult.data,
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
