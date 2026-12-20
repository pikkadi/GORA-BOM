import crypto from 'node:crypto'

const cardCategories = {
  meyveler: [
    { name: 'Elma', visual: '🍎' },
    { name: 'Muz', visual: '🍌' },
    { name: 'Çilek', visual: '🍓' },
    { name: 'Üzüm', visual: '🍇' },
    { name: 'Karpuz', visual: '🍉' },
    { name: 'Portakal', visual: '🍊' },
    { name: 'Kiraz', visual: '🍒' },
    { name: 'Ananas', visual: '🍍' },
    { name: 'Şeftali', visual: '🍑' },
    { name: 'Armut', visual: '🍐' },
    { name: 'Kivi', visual: '🥝' },
    { name: 'Limon', visual: '🍋' },
  ],
  yiyecekler: [
    { name: 'Hamburger', visual: '🍔' },
    { name: 'Pizza', visual: '🍕' },
    { name: 'Patates', visual: '🍟' },
    { name: 'Dondurma', visual: '🍦' },
    { name: 'Pasta', visual: '🍰' },
    { name: 'Simit', visual: '🥯' },
    { name: 'Sushi', visual: '🍣' },
    { name: 'Taco', visual: '🌮' },
    { name: 'Kurabiye', visual: '🍪' },
    { name: 'Çikolata', visual: '🍫' },
    { name: 'Döner', visual: '🥙' },
    { name: 'Patlamış mısır', visual: '🍿' },
  ],
  renkler: [
    { name: 'Kırmızı', visual: '🟥' },
    { name: 'Mavi', visual: '🟦' },
    { name: 'Yeşil', visual: '🟩' },
    { name: 'Sarı', visual: '🟨' },
    { name: 'Mor', visual: '🟪' },
    { name: 'Turuncu', visual: '🟧' },
    { name: 'Siyah', visual: '⬛' },
    { name: 'Beyaz', visual: '⬜' },
    { name: 'Kahverengi', visual: '🟫' },
    { name: 'Pembe', visual: '💗' },
  ],
  'oyun türleri': [
    { name: 'Aksiyon', visual: '⚔️' },
    { name: 'Macera', visual: '🗺️' },
    { name: 'Korku', visual: '👻' },
    { name: 'Yarış', visual: '🏎️' },
    { name: 'Spor', visual: '⚽' },
    { name: 'Strateji', visual: '♟️' },
    { name: 'Bulmaca', visual: '🧩' },
    { name: 'Simülasyon', visual: '🎮' },
    { name: 'Hayatta kalma', visual: '🏕️' },
    { name: 'Rol yapma', visual: '🧙' },
  ],
  hayvanlar: [
    { name: 'Aslan', visual: '🦁' },
    { name: 'Kedi', visual: '🐱' },
    { name: 'Köpek', visual: '🐶' },
    { name: 'Tilki', visual: '🦊' },
    { name: 'Panda', visual: '🐼' },
    { name: 'Penguen', visual: '🐧' },
    { name: 'Kartal', visual: '🦅' },
    { name: 'Yunus', visual: '🐬' },
    { name: 'Fil', visual: '🐘' },
    { name: 'Tavşan', visual: '🐰' },
  ],
  şehirler: [
    { name: 'İstanbul', visual: '🕌' },
    { name: 'Paris', visual: '🗼' },
    { name: 'Tokyo', visual: '🗾' },
    { name: 'New York', visual: '🗽' },
    { name: 'Roma', visual: '🏛️' },
    { name: 'Londra', visual: '🎡' },
    { name: 'Mısır', visual: '🏜️' },
    { name: 'Rio', visual: '🏖️' },
    { name: 'Berlin', visual: '🏰' },
    { name: 'Seul', visual: '🏮' },
  ],
  'filmler ve diziler': [
    { name: 'Bilim Kurgu', visual: '🚀' },
    { name: 'Komedi', visual: '😂' },
    { name: 'Korku', visual: '🔪' },
    { name: 'Animasyon', visual: '🎬' },
    { name: 'Polisiye', visual: '🕵️' },
    { name: 'Fantastik', visual: '🐉' },
    { name: 'Romantik', visual: '💘' },
    { name: 'Belgesel', visual: '🌍' },
    { name: 'Süper Kahraman', visual: '🦸' },
    { name: 'Western', visual: '🤠' },
  ],
  oyunlar: [
    { name: 'Minecraft', visual: '⛏️' },
    { name: 'Valorant', visual: '🎯' },
    { name: 'GTA', visual: '🚓' },
    { name: 'FIFA', visual: '⚽' },
    { name: 'Mario', visual: '🍄' },
    { name: 'Zelda', visual: '🗡️' },
    { name: 'Among Us', visual: '🚀' },
    { name: 'Satranç', visual: '♟️' },
    { name: 'Tetris', visual: '🧱' },
    { name: 'Fortnite', visual: '🪂' },
  ],
  sporlar: [
    { name: 'Futbol', visual: '⚽' },
    { name: 'Basketbol', visual: '🏀' },
    { name: 'Voleybol', visual: '🏐' },
    { name: 'Tenis', visual: '🎾' },
    { name: 'Yüzme', visual: '🏊' },
    { name: 'Boks', visual: '🥊' },
    { name: 'Bisiklet', visual: '🚴' },
    { name: 'Kayak', visual: '⛷️' },
    { name: 'Okçuluk', visual: '🏹' },
    { name: 'Masa Tenisi', visual: '🏓' },
  ],
}

function getCardsForCategory(category) {
  const key = String(category ?? 'Karışık').trim().toLocaleLowerCase('tr-TR')
  if (key === 'karışık' || key === 'karisik') {
    return Object.values(cardCategories).flat()
  }
  return cardCategories[key] ?? cardCategories.meyveler
}

function shuffle(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function makeToken() {
  return crypto.randomBytes(32).toString('hex')
}

const VALID_AVATARS = new Set([
  'kiz-1', 'kiz-2', 'kiz-3', 'kiz-4', 'kiz-5',
  'erkek-1', 'erkek-2', 'erkek-3', 'erkek-4', 'erkek-5',
])

const INACTIVE_TIMEOUT_MS = 15000

export function createGameEngine(options = {}) {
  const getNow = options.now || (() => Date.now())
  const roomsById = new Map()
  const roomsByCode = new Map()
  const sessions = new Map() // token -> { playerId, roomId, expiresAt }
  const kickedTokens = new Set()

  const kickedMessages = new Map() // token -> reason

  function makeRoomCode() {
    for (let i = 0; i < 30; i++) {
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0')
      if (!roomsByCode.has(code)) return code
    }
    return String(crypto.randomInt(100000, 999999))
  }

  function deleteRoom(room) {
    roomsById.delete(room.id)
    roomsByCode.delete(room.room_code)
  }

  function dealRound(room, roundNumber, bomRevealDelayMs = 0, roundNotice = null) {
    const availableCards = getCardsForCategory(room.category)
    if (availableCards.length < room.players.length) {
      return false
    }

    const cardsPerPlayer =
      room.cards_per_player === 'auto'
        ? room.players.length
        : room.cards_per_player === 'minus_one'
          ? Math.max(2, room.players.length - 1)
          : Number(room.cards_per_player) || room.players.length

    const selectedCards = shuffle(availableCards).slice(0, room.players.length)
    const deck = []
    for (const card of selectedCards) {
      for (let i = 0; i < cardsPerPlayer; i++) {
        deck.push({
          id: crypto.randomUUID(),
          name: card.name,
          visual: card.visual,
        })
      }
    }

    let shuffledDeck = shuffle(deck)
    for (let attempt = 0; attempt < 25; attempt++) {
      shuffledDeck = shuffle(deck)
      let hasInstantBom = false
      for (let i = 0; i < room.players.length; i++) {
        const slice = shuffledDeck.slice(i * cardsPerPlayer, (i + 1) * cardsPerPlayer)
        if (slice.length > 0 && slice.every((c) => c.name === slice[0].name)) {
          hasInstantBom = true
          break
        }
      }
      if (!hasInstantBom) break
    }

    const shuffledPlayers = shuffle(room.players)

    room.hands.clear()
    room.pendingPasses.clear()
    room.lastReceivedCard.clear()
    for (const p of room.players) {
      p.afk_strikes = 0
    }
    shuffledPlayers.forEach((player, index) => {
      room.hands.set(
        player.id,
        shuffledDeck.slice(index * cardsPerPlayer, (index + 1) * cardsPerPlayer)
      )
    })

    const now = getNow()
    const bomRevealUntil = bomRevealDelayMs > 0 ? now + bomRevealDelayMs : 0
    const countdownUntil = (bomRevealUntil || now) + 3000

    room.status = 'playing'
    room.current_round = roundNumber
    room.game_state = {
      phase: 'round_start',
      current_round: roundNumber,
      cards_per_player: cardsPerPlayer,
      player_order: shuffledPlayers.map((p) => p.id),
      active_turn_index: 0,
      current_turn_player_id: shuffledPlayers[0]?.id ?? null,
      current_turn: 0,
      category: room.category,
      bom_reveal_until: bomRevealUntil,
      countdown_until: countdownUntil,
      turn_deadline: countdownUntil + room.turn_duration * 1000,
      round_notice: roundNotice,
    }
    return true
  }

  function convertPlayerToBot(room, playerId, kickReason = null) {
    for (const [tok, sess] of sessions.entries()) {
      if (sess.playerId === playerId && sess.roomId === room.id) {
        sessions.delete(tok)
        if (kickReason) {
          kickedMessages.set(tok, kickReason)
        }
      }
    }

    const player = room.players.find((p) => p.id === playerId)
    if (!player) return

    player.is_bot = true
    player.is_host = false
    player.afk_strikes = 0

    const humanPlayers = room.players.filter((p) => !p.is_bot)
    if (humanPlayers.length === 0) {
      deleteRoom(room)
      return
    }

    if (room.host_player_id === playerId) {
      humanPlayers[0].is_host = true
      room.host_player_id = humanPlayers[0].id
    }

    resolveBotTurn(room, true)
  }

  function removePlayerFromRoom(room, playerId, kickReason = null) {
    if (room.status === 'playing' && room.game_state) {
      convertPlayerToBot(room, playerId, kickReason)
      return
    }

    for (const [tok, sess] of sessions.entries()) {
      if (sess.playerId === playerId && sess.roomId === room.id) {
        sessions.delete(tok)
        if (kickReason) {
          kickedMessages.set(tok, kickReason)
        }
      }
    }
    room.hands.delete(playerId)
    room.pendingPasses.delete(playerId)
    room.lastReceivedCard.delete(playerId)
    room.players = room.players.filter((p) => p.id !== playerId)

    const humanPlayers = room.players.filter((p) => !p.is_bot)
    if (humanPlayers.length === 0) {
      deleteRoom(room)
      return
    }

    if (room.host_player_id === playerId) {
      humanPlayers[0].is_host = true
      room.host_player_id = humanPlayers[0].id
    }
  }

  function pruneInactivePlayers(room, skipPlayerId = null) {
    if (!room) return
    const now = getNow()
    const expired = room.players.filter(
      (p) => !p.is_bot && p.id !== skipPlayerId && now - (p.last_seen_at || now) > INACTIVE_TIMEOUT_MS
    )
    for (const p of expired) {
      if (roomsById.has(room.id)) {
        removePlayerFromRoom(room, p.id)
      }
    }
  }

  function pruneAllRooms() {
    for (const room of [...roomsById.values()]) {
      pruneInactivePlayers(room)
    }
  }

  function createRoomRecord(hostPlayerId) {
    const code = makeRoomCode()
    const room = {
      id: crypto.randomUUID(),
      room_code: code,
      host_player_id: hostPlayerId,
      category: 'Karışık',
      total_rounds: 5,
      turn_duration: 10,
      cards_per_player: 'auto',
      current_round: 1,
      status: 'waiting',
      game_state: null,
      last_round_winner: null,
      players: [],
      hands: new Map(),
      pendingPasses: new Map(),
      lastReceivedCard: new Map(),
    }
    roomsById.set(room.id, room)
    roomsByCode.set(code, room)
    return room
  }

  function getSession(token) {
    if (typeof token !== 'string' || token.length !== 64) {
      return { error: { status: 401, message: 'Geçersiz oyuncu oturumu.' } }
    }
    if (kickedMessages.has(token)) {
      const reason = kickedMessages.get(token)
      kickedMessages.delete(token)
      return { error: { status: 403, message: reason } }
    }
    if (kickedTokens.has(token)) {
      kickedTokens.delete(token)
      return { error: { status: 403, message: 'Yönetici tarafından odadan çıkarıldın.' } }
    }
    const session = sessions.get(token)
    const now = getNow()
    if (!session || session.expiresAt < now) {
      sessions.delete(token)
      return { error: { status: 401, message: 'Oturum bulunamadı veya süresi dolmuş.' } }
    }
    const room = roomsById.get(session.roomId)
    if (!room) {
      sessions.delete(token)
      return { error: { status: 401, message: 'Oyun oturumu sona erdi.' } }
    }
    pruneInactivePlayers(room, session.playerId)
    const player = room.players.find((p) => p.id === session.playerId)
    if (!player) {
      sessions.delete(token)
      return { error: { status: 401, message: 'Bağlantı zaman aşımı nedeniyle odadan çıkarıldın.' } }
    }
    player.last_seen_at = now
    return { session, room }
  }

  function syncTurnOrder(room) {
    if (!room.game_state) return []
    const order = room.game_state.player_order.filter((id) =>
      room.players.some((p) => p.id === id)
    )
    room.game_state.player_order = order
    if (order.length === 0) {
      room.game_state.current_turn_player_id = null
      return []
    }
    const idx = (room.game_state.active_turn_index || 0) % order.length
    room.game_state.active_turn_index = idx
    room.game_state.current_turn_player_id = order[idx]
    return order
  }

  function passSingleCard(room, senderId, cardId) {
    const order = syncTurnOrder(room)
    if (order.length === 0) return

    const idx = room.game_state.active_turn_index
    const hand = room.hands.get(senderId) || []
    const cardIdx = hand.findIndex((c) => c.id === cardId)
    room.lastReceivedCard.delete(senderId)

    if (cardIdx !== -1) {
      const [card] = hand.splice(cardIdx, 1)
      const receiverId = order[(idx + 1) % order.length]
      const receiverHand = room.hands.get(receiverId) || []
      receiverHand.push(card)
      room.hands.set(receiverId, receiverHand)
      room.lastReceivedCard.set(receiverId, card.id)
    }

    const nextIdx = (idx + 1) % order.length
    room.game_state.active_turn_index = nextIdx
    room.game_state.current_turn_player_id = order[nextIdx]
    room.game_state.current_turn += 1
    room.game_state.turn_started_at = getNow()
    room.game_state.turn_deadline = getNow() + room.turn_duration * 1000
  }

  function pickBotCard(hand) {
    if (hand.length === 0) return null
    const counts = new Map()
    for (const c of hand) {
      counts.set(c.name, (counts.get(c.name) || 0) + 1)
    }
    const sorted = [...hand].sort((a, b) => counts.get(a.name) - counts.get(b.name))
    return sorted[0]
  }

  function resolveBotTurn(room, immediate = false) {
    if (room.status !== 'playing' || !room.game_state) return
    const now = getNow()
    if (now < room.game_state.countdown_until) return

    let guard = 0
    while (guard < 10) {
      guard += 1
      const order = syncTurnOrder(room)
      if (order.length === 0) break
      const currentId = room.game_state.current_turn_player_id
      const currentPlayer = room.players.find((p) => p.id === currentId)
      if (!currentPlayer || !currentPlayer.is_bot) break

      const turnStart = room.game_state.turn_started_at || room.game_state.countdown_until || 0
      if (!immediate && now - turnStart < 700) break

      const hand = room.hands.get(currentId) || []
      const card = pickBotCard(hand)
      if (!card) break
      passSingleCard(room, currentId, card.id)
      if (!immediate) break
    }
  }

  function resolveTurnIfExpired(room) {
    if (room.status !== 'playing' || !room.game_state) return
    resolveBotTurn(room)
    if (getNow() < room.game_state.turn_deadline) return

    const order = syncTurnOrder(room)
    if (order.length === 0) return

    const currentPlayerId = room.game_state.current_turn_player_id
    const currentPlayer = room.players.find((p) => p.id === currentPlayerId)
    if (currentPlayer && !currentPlayer.is_bot) {
      currentPlayer.afk_strikes = (currentPlayer.afk_strikes || 0) + 1
      if (currentPlayer.afk_strikes >= 2) {
        convertPlayerToBot(
          room,
          currentPlayerId,
          '2 tur üst üste kart atmadığın için yerine bot atandı.'
        )
        return
      }
    }

    const hand = room.hands.get(currentPlayerId) || []
    if (hand.length > 0) {
      const randomCard = hand[crypto.randomInt(0, hand.length)]
      passSingleCard(room, currentPlayerId, randomCard.id)
    }
  }

  function handleAction(body) {
    const action = body?.action

    if (action === 'list_rooms') {
      pruneAllRooms()
      const rooms = [...roomsById.values()].map((room) => {
        const host = room.players.find((p) => p.id === room.host_player_id)
        return {
          id: room.id,
          room_code: room.room_code,
          host_name: host?.player_name || 'Yönetici',
          player_count: room.players.length,
          category: room.category,
          total_rounds: room.total_rounds,
          status: room.status,
        }
      })
      return { status: 200, data: { success: true, rooms } }
    }

    if (action === 'create_room') {
      pruneAllRooms()
      const name = String(body.name ?? '').trim()
      const rawAvatar = String(body.avatar ?? 'kiz-1').trim()
      const avatar = VALID_AVATARS.has(rawAvatar) ? rawAvatar : 'kiz-1'

      if (name.length < 2 || name.length > 20) {
        return { status: 400, data: { error: 'İsim 2-20 karakter olmalı.' } }
      }

      const playerId = crypto.randomUUID()
      const token = makeToken()
      const now = getNow()
      const room = createRoomRecord(playerId)

      room.players.push({
        id: playerId,
        player_name: name,
        avatar,
        is_host: true,
        score: 0,
        joined_at: new Date(now).toISOString(),
        last_seen_at: now,
      })

      sessions.set(token, {
        playerId,
        roomId: room.id,
        expiresAt: now + 24 * 60 * 60 * 1000,
      })

      return {
        status: 200,
        data: {
          success: true,
          room_id: room.id,
          room_code: room.room_code,
          player_id: playerId,
          player_token: token,
          player_name: name,
          category: room.category,
          total_rounds: room.total_rounds,
        },
      }
    }

    if (action === 'join_room' || action === 'join_game') {
      pruneAllRooms()
      const name = String(body.name ?? '').trim()
      const rawAvatar = String(body.avatar ?? 'kiz-1').trim()
      const avatar = VALID_AVATARS.has(rawAvatar) ? rawAvatar : 'kiz-1'
      const roomCode = String(body.room_code ?? '').trim()

      if (name.length < 2 || name.length > 20) {
        return { status: 400, data: { error: 'İsim 2-20 karakter olmalı.' } }
      }

      let room = null
      if (roomCode) {
        room = roomsByCode.get(roomCode)
      } else {
        room = [...roomsById.values()].find((r) => r.status === 'waiting') || null
      }

      if (!room) {
        return { status: 404, data: { error: 'Oda bulunamadı. Yeni oda oluşturabilirsin.' } }
      }
      if (room.status !== 'waiting') {
        return {
          status: 400,
          data: { error: 'Bu odada oyun şu anda devam ediyor. Başka bir odaya katıl veya yeni oda kur.' },
        }
      }

      const playerId = crypto.randomUUID()
      const token = makeToken()
      const now = getNow()

      room.players.push({
        id: playerId,
        player_name: name,
        avatar,
        is_host: false,
        score: 0,
        joined_at: new Date(now).toISOString(),
        last_seen_at: now,
      })

      sessions.set(token, {
        playerId,
        roomId: room.id,
        expiresAt: now + 24 * 60 * 60 * 1000,
      })

      return {
        status: 200,
        data: {
          success: true,
          room_id: room.id,
          room_code: room.room_code,
          player_id: playerId,
          player_token: token,
          player_name: name,
          category: room.category,
          total_rounds: room.total_rounds,
        },
      }
    }

    if (action === 'update_settings') {
      const { session, room, error } = getSession(body?.player_token)
      if (error) return { status: error.status, data: { error: error.message } }

      if (session.playerId !== room.host_player_id) {
        return { status: 403, data: { error: 'Ayarları yalnızca yönetici değiştirebilir.' } }
      }
      if (room.status !== 'waiting') {
        return { status: 400, data: { error: 'Oyun başladıktan sonra ayar değiştirilemez.' } }
      }

      if (body.category !== undefined) {
        const category = String(body.category).trim()
        if (category.length >= 1 && category.length <= 40) {
          room.category = category
        }
      }
      if (body.total_rounds !== undefined) {
        const totalRounds = Number(body.total_rounds)
        if ([1, 3, 5, 10].includes(totalRounds)) {
          room.total_rounds = totalRounds
        }
      }
      if (body.turn_duration !== undefined) {
        const turnDuration = Number(body.turn_duration)
        if ([5, 10, 15].includes(turnDuration)) {
          room.turn_duration = turnDuration
        }
      }
      if (body.cards_per_player !== undefined) {
        if (body.cards_per_player === 'auto' || body.cards_per_player === 'minus_one') {
          room.cards_per_player = body.cards_per_player
        } else {
          const cardsPerPlayer = Number(body.cards_per_player)
          if ([3, 5, 7, 10].includes(cardsPerPlayer)) {
            room.cards_per_player = cardsPerPlayer
          }
        }
      }

      return {
        status: 200,
        data: {
          success: true,
          category: room.category,
          total_rounds: room.total_rounds,
          turn_duration: room.turn_duration,
          cards_per_player: room.cards_per_player,
        },
      }
    }

    if (action === 'get_room') {
      const { session, room, error } = getSession(body?.player_token)
      if (error) return { status: error.status, data: { error: error.message } }

      resolveTurnIfExpired(room)

      return {
        status: 200,
        data: {
          success: true,
          server_now: getNow(),
          room: {
            id: room.id,
            room_code: room.room_code,
            category: room.category,
            total_rounds: room.total_rounds,
            turn_duration: room.turn_duration,
            cards_per_player: room.cards_per_player,
            current_round: room.current_round,
            status: room.status,
            host_player_id: room.host_player_id,
            game_state: room.game_state,
            last_round_winner: room.last_round_winner,
          },
          players: room.players.map((p) => ({
            ...p,
            has_submitted: room.pendingPasses.has(p.id),
          })),
          current_player_id: session.playerId,
          hand: room.hands.get(session.playerId) ?? [],
          locked_card_id: null,
          is_eliminated: false,
        },
      }
    }

    if (action === 'start_game') {
      const { session, room, error } = getSession(body?.player_token)
      if (error) return { status: error.status, data: { error: error.message } }

      if (session.playerId !== room.host_player_id) {
        return { status: 403, data: { error: 'Oyunu yalnızca oda yöneticisi başlatabilir.' } }
      }
      if (room.status !== 'waiting') {
        return { status: 400, data: { error: 'Oyun zaten başlamış.' } }
      }
      if (room.players.length < 3) {
        return { status: 400, data: { error: 'Oyunu başlatmak için en az 3 oyuncu gerekli.' } }
      }

      room.last_round_winner = null
      if (!dealRound(room, 1)) {
        return { status: 400, data: { error: 'Bu kategori için yeterli kart yok.' } }
      }

      return {
        status: 200,
        data: {
          success: true,
          message: 'Kartlar dağıtıldı, oyun başladı!',
          player_count: room.players.length,
          cards_per_player: room.players.length,
        },
      }
    }

    if (action === 'leave_room') {
      const token = String(body?.player_token ?? '')
      const { session, room, error } = getSession(token)
      if (error) return { status: error.status, data: { error: error.message } }

      removePlayerFromRoom(room, session.playerId)

      return {
        status: 200,
        data: {
          success: true,
          room_closed: false,
          message: 'Odadan ayrıldın.',
        },
      }
    }

    if (action === 'kick_player') {
      const { session, room, error } = getSession(body?.player_token)
      if (error) return { status: error.status, data: { error: error.message } }

      if (session.playerId !== room.host_player_id) {
        return { status: 403, data: { error: 'Oyuncu atma yetkisi yalnızca yöneticide.' } }
      }

      const targetPlayerId = String(body?.target_player_id ?? '').trim()
      if (!targetPlayerId || targetPlayerId === session.playerId) {
        return { status: 400, data: { error: 'Geçersiz oyuncu seçimi.' } }
      }

      const targetPlayer = room.players.find((p) => p.id === targetPlayerId)
      if (!targetPlayer) {
        return { status: 404, data: { error: 'Oyuncu odada bulunamadı.' } }
      }

      removePlayerFromRoom(room, targetPlayerId, 'Yönetici tarafından odadan çıkarıldın.')

      return {
        status: 200,
        data: {
          success: true,
          kicked_player_name: targetPlayer.player_name,
          message: `${targetPlayer.player_name} odadan çıkarıldı.`,
        },
      }
    }

    if (action === 'reset_room') {
      const { session, room, error } = getSession(body?.player_token)
      if (error) return { status: error.status, data: { error: error.message } }

      if (session.playerId !== room.host_player_id) {
        return { status: 403, data: { error: 'Yeni oyunu yalnızca yönetici başlatabilir.' } }
      }

      room.status = 'waiting'
      room.current_round = 1
      room.game_state = null
      room.last_round_winner = null
      room.hands.clear()
      room.pendingPasses.clear()
      room.players = room.players.filter((p) => !p.is_bot)
      for (const p of room.players) {
        p.score = 0
      }

      return { status: 200, data: { success: true } }
    }

    if (action === 'submit_pass') {
      const { session, room, error } = getSession(body?.player_token)
      if (error) return { status: error.status, data: { error: error.message } }

      const cardId = String(body?.card_id ?? '').trim()
      if (!cardId || cardId.length > 100) {
        return { status: 400, data: { error: 'Gönderilecek kart seçilmedi.' } }
      }
      if (room.status !== 'playing') {
        return { status: 400, data: { error: 'Oyun şu anda devam etmiyor.' } }
      }
      resolveTurnIfExpired(room)

      if (room.game_state && getNow() < room.game_state.countdown_until) {
        return { status: 400, data: { error: 'Oyun başlamak üzere, geri sayımı bekle!' } }
      }

      const hand = room.hands.get(session.playerId) || []
      if (!hand.some((c) => c.id === cardId)) {
        return { status: 400, data: { error: 'Seçilen kart elinde bulunamadı.' } }
      }

      const order = syncTurnOrder(room)
      if (order.length === 0 || room.game_state.current_turn_player_id !== session.playerId) {
        return { status: 400, data: { error: 'Şu anda kart atma sırası sende değil!' } }
      }

      const player = room.players.find((p) => p.id === session.playerId)
      if (player) {
        player.afk_strikes = 0
      }

      passSingleCard(room, session.playerId, cardId)
      resolveBotTurn(room)

      return {
        status: 200,
        data: {
          success: true,
          message: 'Kartın gönderildi!',
        },
      }
    }

    if (action === 'claim_bom') {
      const { session, room, error } = getSession(body?.player_token)
      if (error) return { status: error.status, data: { error: error.message } }

      if (room.status !== 'playing') {
        return { status: 400, data: { error: 'Oyun şu anda devam etmiyor.' } }
      }
      resolveTurnIfExpired(room)

      if (room.game_state && getNow() < room.game_state.countdown_until) {
        return { status: 400, data: { error: 'Oyun başlamak üzere, geri sayımı bekle!' } }
      }

      const hand = room.hands.get(session.playerId) || []
      const requiredCount = room.game_state?.cards_per_player || room.players.length
      if (
        requiredCount === 0 ||
        hand.length !== requiredCount ||
        !hand.every((c) => c.name === hand[0].name)
      ) {
        return {
          status: 400,
          data: { error: `BOM yapmak için elinde ${requiredCount} adet aynı kart olmalı!` },
        }
      }

      const player = room.players.find((p) => p.id === session.playerId)
      if (!player) {
        return { status: 404, data: { error: 'Oyuncu bulunamadı.' } }
      }

      player.score += 10
      room.last_round_winner = {
        player_id: player.id,
        player_name: player.player_name,
        player_avatar: player.avatar,
        card_name: hand[0].name,
        card_visual: hand[0].visual,
        round: room.current_round,
      }

      if (room.current_round < room.total_rounds) {
        dealRound(room, room.current_round + 1, 4000)
      } else {
        const maxScore = Math.max(...room.players.map((p) => p.score || 0))
        const topPlayers = room.players.filter((p) => (p.score || 0) === maxScore)
        if (topPlayers.length > 1) {
          room.total_rounds += 1
          dealRound(
            room,
            room.current_round + 1,
            4000,
            '⚖️ Puanlar berabere! Kazanan belli olana kadar ek tur eklendi!'
          )
        } else {
          room.status = 'finished'
          room.hands.clear()
          room.pendingPasses.clear()
        }
      }

      return {
        status: 200,
        data: {
          success: true,
          won_round: true,
          score: player.score,
          game_finished: room.status === 'finished',
          message: 'BOM! +10 puan kazandın!',
        },
      }
    }

    return { status: 400, data: { error: 'Geçersiz işlem.' } }
  }

  return { handleAction }
}
