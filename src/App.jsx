
import { useState, useEffect, useCallback, useRef } from 'react'
import './App.css'
import { AVATARS, Avatar } from './avatars.jsx'
import { playRoundStartSound, playTickSound, playBomSound, playTurnAlertSound } from './sounds.js'

const SESSION_KEY = 'gora_bom_player_token'

async function gameRequest(data) {
  const response = await fetch('/api/game', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  const resultText = await response.text()
  let result = {}
  try {
    result = resultText ? JSON.parse(resultText) : {}
  } catch {
    throw new Error('Sunucuya bağlanılamadı. Lütfen tekrar dene.')
  }

  if (!response.ok) {
    throw new Error(result.error || 'Bir hata oluştu.')
  }

  return result
}

function App() {
  const [playerName, setPlayerName] = useState('')
  const [roomCode, setRoomCode] = useState(() => {
    if (typeof window === 'undefined') return ''
    return new URLSearchParams(window.location.search).get('oda') || ''
  })
  const [availableRooms, setAvailableRooms] = useState([])
  const [gender, setGender] = useState('kiz')
  const [selectedAvatar, setSelectedAvatar] = useState('kiz-1')
  const [loading, setLoading] = useState(false)
  const [startLoading, setStartLoading] = useState(false)
  const [passLoading, setPassLoading] = useState(false)
  const [bomLoading, setBomLoading] = useState(false)
  const [leaveLoading, setLeaveLoading] = useState(false)
  const [kickLoadingId, setKickLoadingId] = useState(null)
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false)
  const [selectedCardId, setSelectedCardId] = useState(null)
  const [passMessage, setPassMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [noticeMessage, setNoticeMessage] = useState('')
  const [activeRoom, setActiveRoom] = useState(null)
  const [currentPlayerId, setCurrentPlayerId] = useState(null)
  const [playerToken, setPlayerToken] = useState(null)
  const [players, setPlayers] = useState([])
  const [hand, setHand] = useState([])
  const [serverOffsetMs, setServerOffsetMs] = useState(0)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [isTabInactive, setIsTabInactive] = useState(() =>
    typeof document !== 'undefined' ? document.hidden || !document.hasFocus() : false
  )

  const handSignatureRef = useRef(null)
  const leavingRef = useRef(false)
  const announcedRoundRef = useRef(null)
  const lastCountdownSecRef = useRef(null)
  const wasTurnActiveRef = useRef(false)

  const discordLink = 'https://discord.gg/gora'

  const clearLocalRoom = useCallback((message = '') => {
    leavingRef.current = true
    localStorage.removeItem(SESSION_KEY)
    setPlayerToken(null)
    setActiveRoom(null)
    setCurrentPlayerId(null)
    setPlayers([])
    setHand([])
    setSelectedCardId(null)
    setPassMessage('')
    setErrorMessage('')
    setNoticeMessage(message)
    setShowLeaveConfirm(false)
    handSignatureRef.current = null
    announcedRoundRef.current = null
    lastCountdownSecRef.current = null
  }, [])

  const refreshRoom = useCallback(async (token) => {
    if (leavingRef.current) return

    const result = await gameRequest({
      action: 'get_room',
      player_token: token,
    })

    if (result.room?.status === 'closed') {
      clearLocalRoom('Yönetici odadan ayrıldı. Oda kapatıldı. 💜')
      return
    }

    const newHand = Array.isArray(result.hand) ? result.hand : []
    const newSignature = newHand
      .filter((card) => card && card.id)
      .map((card) => card.id)
      .sort()
      .join(',')

    if (
      handSignatureRef.current !== null &&
      handSignatureRef.current !== newSignature
    ) {
      setSelectedCardId(null)
      setPassMessage(
        newHand.length > 0 ? 'Yeni kartların geldi! Sıra sende. 🃏' : ''
      )
    }

    handSignatureRef.current = newSignature

    if (result.server_now) {
      setServerOffsetMs(result.server_now - Date.now())
    }

    setActiveRoom(result.room)
    setPlayers(result.players || [])
    setCurrentPlayerId(result.current_player_id)
    setHand(newHand)
  }, [clearLocalRoom])

  useEffect(() => {
    const savedToken = localStorage.getItem(SESSION_KEY)

    if (!savedToken) return

    leavingRef.current = false
    setPlayerToken(savedToken)

    refreshRoom(savedToken).catch((error) => {
      console.error('Oturum geri yükleme hatası:', error)
      clearLocalRoom('Oturum sona erdi. Yeniden giriş yapabilirsin.')
    })
  }, [refreshRoom, clearLocalRoom])

  useEffect(() => {
    if (!activeRoom || !playerToken) return

    const pollMs = activeRoom.status === 'playing' ? 1000 : 2500
    const interval = setInterval(() => {
      refreshRoom(playerToken).catch((error) => {
        console.error('Oda yenileme hatası:', error)

        if (error.message?.includes('çıkarıldın') || error.message?.includes('bot atandı')) {
          clearLocalRoom(error.message)
          return
        }
        if (error.message?.includes('Oturum')) {
          clearLocalRoom('Oturum sona erdi. Ana ekrana döndün.')
        }
      })
    }, pollMs)

    return () => clearInterval(interval)
  }, [activeRoom?.id, activeRoom?.status, playerToken, refreshRoom, clearLocalRoom])

  useEffect(() => {
    if (activeRoom) return

    let cancelled = false
    const loadRooms = () => {
      gameRequest({ action: 'list_rooms' })
        .then((res) => {
          if (!cancelled && Array.isArray(res.rooms)) {
            setAvailableRooms(res.rooms)
          }
        })
        .catch(() => {})
    }

    loadRooms()
    const interval = setInterval(loadRooms, 3000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [activeRoom])

  useEffect(() => {
    if (activeRoom?.status !== 'playing') return

    setNowMs(Date.now())
    const timer = setInterval(() => {
      setNowMs(Date.now())
    }, 100)

    return () => clearInterval(timer)
  }, [activeRoom?.status])

  useEffect(() => {
    if (activeRoom?.status !== 'playing') {
      announcedRoundRef.current = null
      lastCountdownSecRef.current = null
      return
    }

    const roundNum = activeRoom.current_round || 1
    if (announcedRoundRef.current !== roundNum) {
      announcedRoundRef.current = roundNum
      lastCountdownSecRef.current = null
      if (roundNum > 1 && activeRoom.last_round_winner) {
        playBomSound()
        setTimeout(() => playRoundStartSound(), 280)
      } else {
        playRoundStartSound()
      }
    }
  }, [activeRoom?.status, activeRoom?.current_round, activeRoom?.last_round_winner])

  useEffect(() => {
    if (activeRoom?.status !== 'playing') return
    const adjustedNow = nowMs + serverOffsetMs
    const bomRevealUntil = activeRoom.game_state?.bom_reveal_until || 0
    if (adjustedNow < bomRevealUntil) return

    const countdownUntil = activeRoom.game_state?.countdown_until || 0
    const leftMs = Math.max(0, countdownUntil - adjustedNow)
    if (leftMs <= 0) return

    const sec = Math.ceil(leftMs / 1000)
    if (lastCountdownSecRef.current !== sec) {
      lastCountdownSecRef.current = sec
      playTickSound()
    }
  }, [
    activeRoom?.status,
    activeRoom?.game_state?.bom_reveal_until,
    activeRoom?.game_state?.countdown_until,
    nowMs,
    serverOffsetMs,
  ])

  const enterRoom = async (mode, targetCode = '') => {
    if (!playerName.trim()) {
      setErrorMessage('Lütfen oyuncu adını yaz!')
      return
    }

    if (playerName.trim().length < 2 || playerName.trim().length > 20) {
      setErrorMessage('Oyuncu adı 2-20 karakter olmalı.')
      return
    }

    if (mode === 'join' && !/^\d{6}$/.test(targetCode.trim())) {
      setErrorMessage('Lütfen 6 haneli oda kodunu yaz!')
      return
    }

    setLoading(true)
    setErrorMessage('')

    try {
      const result = await gameRequest(
        mode === 'create'
          ? {
              action: 'create_room',
              name: playerName.trim(),
              avatar: selectedAvatar,
            }
          : {
              action: 'join_room',
              name: playerName.trim(),
              avatar: selectedAvatar,
              room_code: targetCode.trim(),
            }
      )

      leavingRef.current = false
      handSignatureRef.current = null

      localStorage.setItem(SESSION_KEY, result.player_token)

      setPlayerToken(result.player_token)
      setCurrentPlayerId(result.player_id)

      await refreshRoom(result.player_token)
      setNoticeMessage('')
    } catch (error) {
      console.error('Oda işlemi hatası:', error)
      setErrorMessage(error.message || 'Bir hata oluştu. Tekrar dene.')
    } finally {
      setLoading(false)
    }
  }

  const updateSettings = async (nextCategory, nextRounds, nextDuration, nextCardsPerPlayer) => {
    if (!playerToken) return
    try {
      await gameRequest({
        action: 'update_settings',
        player_token: playerToken,
        category: nextCategory,
        total_rounds: Number(nextRounds),
        turn_duration: Number(nextDuration),
        cards_per_player: nextCardsPerPlayer,
      })
      await refreshRoom(playerToken)
    } catch (error) {
      setErrorMessage(error.message || 'Ayar güncellenemedi.')
    }
  }

  const resetRoom = async () => {
    if (!playerToken) return
    try {
      await gameRequest({
        action: 'reset_room',
        player_token: playerToken,
      })
      setSelectedCardId(null)
      setPassMessage('')
      await refreshRoom(playerToken)
    } catch (error) {
      setErrorMessage(error.message || 'Oyun sıfırlanamadı.')
    }
  }

  const startGame = async () => {
    if (!playerToken || !activeRoom) return

    if (players.length < 3) {
      setErrorMessage('Oyunu başlatmak için en az 3 oyuncu gerekli!')
      return
    }

    setStartLoading(true)
    setErrorMessage('')

    try {
      await gameRequest({
        action: 'start_game',
        player_token: playerToken,
      })

      setSelectedCardId(null)
      setPassMessage('')
      await refreshRoom(playerToken)
    } catch (error) {
      setErrorMessage(error.message || 'Oyun başlatılamadı.')
    } finally {
      setStartLoading(false)
    }
  }

  const submitPass = async () => {
    if (!playerToken || !selectedCardId || !isMyTurn || passLoading) {
      return
    }

    setPassLoading(true)
    setErrorMessage('')
    setPassMessage('')

    try {
      await gameRequest({
        action: 'submit_pass',
        player_token: playerToken,
        card_id: selectedCardId,
      })

      setSelectedCardId(null)
      setPassMessage('Kartın gönderildi! Sıra sonraki oyuncuya geçti. 💜')

      await refreshRoom(playerToken)
    } catch (error) {
      setErrorMessage(error.message || 'Kart gönderilemedi.')
    } finally {
      setPassLoading(false)
    }
  }

  const claimBom = async () => {
    if (!playerToken || bomLoading) return

    setBomLoading(true)
    setErrorMessage('')

    try {
      await gameRequest({
        action: 'claim_bom',
        player_token: playerToken,
      })

      setSelectedCardId(null)
      setPassMessage('')
      await refreshRoom(playerToken)
    } catch (error) {
      setErrorMessage(error.message || 'BOM yapılamadı.')
    } finally {
      setBomLoading(false)
    }
  }

  const kickPlayer = async (targetPlayerId) => {
    if (!playerToken || !targetPlayerId || kickLoadingId) return

    setKickLoadingId(targetPlayerId)
    setErrorMessage('')

    try {
      await gameRequest({
        action: 'kick_player',
        player_token: playerToken,
        target_player_id: targetPlayerId,
      })
      await refreshRoom(playerToken)
    } catch (error) {
      setErrorMessage(error.message || 'Oyuncu atılamadı.')
    } finally {
      setKickLoadingId(null)
    }
  }

  const leaveRoom = async () => {
    if (leaveLoading) return

    if (!playerToken) {
      clearLocalRoom('Ana ekrana döndün.')
      return
    }

    setLeaveLoading(true)
    setErrorMessage('')

    try {
      const result = await gameRequest({
        action: 'leave_room',
        player_token: playerToken,
      })

      const message = result.room_closed
        ? 'Yönetici ayrıldı. Oda kapatıldı. 💜'
        : 'Odadan başarıyla ayrıldın! 💜'

      clearLocalRoom(message)
    } catch (error) {
      console.error('Odadan ayrılma hatası:', error)
      clearLocalRoom('Odadan ayrıldın! 💜')
    } finally {
      setLeaveLoading(false)
    }
  }

  const isHost =
    activeRoom && currentPlayerId === activeRoom.host_player_id

  const currentTurnPlayerId = activeRoom?.game_state?.current_turn_player_id || null
  const isMyTurn = Boolean(currentTurnPlayerId && currentPlayerId === currentTurnPlayerId)
  const currentTurnPlayer = players.find((p) => p.id === currentTurnPlayerId) || null
  const isTurnActiveNow = Boolean(
    activeRoom?.status === 'playing' &&
      isMyTurn &&
      nowMs + serverOffsetMs >= (activeRoom.game_state?.countdown_until || 0)
  )

  useEffect(() => {
    const updateTabState = () => {
      setIsTabInactive(document.hidden || !document.hasFocus())
    }
    document.addEventListener('visibilitychange', updateTabState)
    window.addEventListener('blur', updateTabState)
    window.addEventListener('focus', updateTabState)
    return () => {
      document.removeEventListener('visibilitychange', updateTabState)
      window.removeEventListener('blur', updateTabState)
      window.removeEventListener('focus', updateTabState)
    }
  }, [])

  useEffect(() => {
    if (isTurnActiveNow && !wasTurnActiveRef.current && isTabInactive) {
      playTurnAlertSound()
    }
    wasTurnActiveRef.current = isTurnActiveNow
  }, [isTurnActiveNow, isTabInactive])

  useEffect(() => {
    const iconLink = document.querySelector("link[rel~='icon']")
    const defaultTitle = 'gora-bom'
    const defaultIcon = '/favicon.svg'

    if (!isTurnActiveNow || !isTabInactive) {
      document.title = defaultTitle
      if (iconLink) iconLink.href = defaultIcon
      return
    }

    const makeYellowFavicon = (bright) => {
      const fill = bright ? '%23facc15' : '%23f59e0b'
      const glow = bright ? '%23fef08a' : '%23fbbf24'
      return `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><circle cx='32' cy='32' r='28' fill='${glow}' opacity='0.45'/><circle cx='32' cy='32' r='20' fill='${fill}' stroke='%23ffffff' stroke-width='4'/></svg>`
    }

    let step = 0
    const applyFlash = () => {
      const bright = step % 2 === 0
      document.title = bright ? '🟡 SIRA SENDE! — GORA BOM' : '⚠️ KARTINI AT! — GORA BOM'
      if (iconLink) iconLink.href = makeYellowFavicon(bright)
      step += 1
    }

    applyFlash()
    const timer = setInterval(applyFlash, 650)

    return () => {
      clearInterval(timer)
      document.title = defaultTitle
      if (iconLink) iconLink.href = defaultIcon
    }
  }, [isTurnActiveNow, isTabInactive])

  const validHand = hand.filter((card) => card && card.id)
  const requiredBomCount = activeRoom?.game_state?.cards_per_player || players.length
  const canBom =
    requiredBomCount > 0 &&
    validHand.length === requiredBomCount &&
    validHand.every((card) => card.name === validHand[0].name)

  const sortedPlayers = [...players].sort((a, b) => (b.score || 0) - (a.score || 0))

  const discordButton = (
    <a
      className="discord-bottom"
      href={discordLink}
      target="_blank"
      rel="noreferrer"
    >
      💜 GORA DISCORD SUNUCUSU
    </a>
  )

  return (
    <main className="page">
      <nav className="navbar">
        <div className="brand">
          <span className="brand-icon">🍓</span>
          <span>GORA <b>BOM</b></span>
        </div>

        <div className="nav-right">
          <span className="online">● OYUNA HAZIR</span>
          <a className="discord-link" href={discordLink} target="_blank" rel="noreferrer">
            💜 DISCORD'A KATIL
          </a>
        </div>
      </nav>

      {!activeRoom && (
        <>
          <section className="hero">
            <div className="sparkle">✦ ✧ ✦</div>
            <div className="fruit">🍓 🍇 🍐 🍎 🍉</div>

            <p className="eyebrow">GORA ETKİNLİKLERİ SUNAR</p>
            <h1>Hazır mısın?<br /><span>BOM!</span></h1>

            <p className="description">
              Kartlarını topla, arkadaşlarına kart uzat
              ve aynı kartları tamamlayarak kazan!
            </p>

            <form
              className="join-box"
              onSubmit={(e) => {
                e.preventDefault()
                if (/^\d{6}$/.test(roomCode.trim())) {
                  enterRoom('join', roomCode.trim())
                } else {
                  enterRoom('create')
                }
              }}
            >
              <input
                className="join-input"
                placeholder="Oyuncu adını yaz (2-20 karakter)..."
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                maxLength={20}
              />
              <button
                className="primary"
                type="button"
                disabled={loading}
                onClick={() => enterRoom('create')}
              >
                {loading ? 'BEKLE...' : '✦ YENİ ODA OLUŞTUR'}
              </button>
            </form>

            <div className="rooms-browser">
              <div className="room-code-join">
                <input
                  className="join-input code-input"
                  placeholder="6 haneli oda kodu"
                  value={roomCode}
                  maxLength={6}
                  onChange={(e) => setRoomCode(e.target.value.replace(/\D/g, ''))}
                />
                <button
                  type="button"
                  className="secondary"
                  disabled={loading}
                  onClick={() => enterRoom('join', roomCode)}
                >
                  KODLA KATIL →
                </button>
              </div>

              {availableRooms.length > 0 && (
                <div className="open-rooms-list">
                  <div className="open-rooms-title">
                    🎮 Açık Odalar ({availableRooms.length})
                  </div>
                  {availableRooms.map((room) => (
                    <div className="open-room-row" key={room.id}>
                      <div className="open-room-info">
                        <b>👑 {room.host_name}</b>
                        <span>
                          Oda #{room.room_code} • {room.player_count} Oyuncu • {room.category}
                        </span>
                      </div>
                      {room.status === 'waiting' ? (
                        <button
                          type="button"
                          className="primary open-room-join-btn"
                          disabled={loading}
                          onClick={() => enterRoom('join', room.room_code)}
                        >
                          KATIL
                        </button>
                      ) : (
                        <span className="open-room-playing">Oyunda</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="avatar-picker">
              <div className="gender-tabs">
                <button
                  type="button"
                  className={gender === 'kiz' ? 'gender-tab active' : 'gender-tab'}
                  onClick={() => {
                    setGender('kiz')
                    setSelectedAvatar('kiz-1')
                  }}
                >
                  👧 Kız Profilleri
                </button>
                <button
                  type="button"
                  className={gender === 'erkek' ? 'gender-tab active' : 'gender-tab'}
                  onClick={() => {
                    setGender('erkek')
                    setSelectedAvatar('erkek-1')
                  }}
                >
                  👦 Erkek Profilleri
                </button>
              </div>

              <div className="avatar-grid">
                {AVATARS.filter((a) => a.gender === gender).map((avatar) => (
                  <button
                    type="button"
                    key={avatar.id}
                    className={
                      selectedAvatar === avatar.id
                        ? 'avatar-choice selected'
                        : 'avatar-choice'
                    }
                    onClick={() => setSelectedAvatar(avatar.id)}
                  >
                    <Avatar avatarId={avatar.id} size={54} />
                    <span>{avatar.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {errorMessage && (
              <p className="error-message">{errorMessage}</p>
            )}

            {noticeMessage && (
              <p className="game-note">{noticeMessage}</p>
            )}

            <div className="features">
              <div><span>👥</span><b>Arkadaşlarınla oyna</b></div>
              <div><span>🃏</span><b>Gizli kartlarını topla</b></div>
              <div><span>🏆</span><b>BOM yap ve kazan</b></div>
            </div>
          </section>

          <section className="bottom">
            <p>🍓 GORA BOM</p>
            <span>Arkadaşlarınla eğlencenin yeni adresi.</span>
            {discordButton}
          </section>
        </>
      )}

      {activeRoom && activeRoom.status === 'waiting' && (
        <div className="modal-backdrop">
          <div className="modal lobby-modal">
            <div className="modal-fruit">🎮</div>
            <h2>Oyun lobisi</h2>
            <p>Arkadaşlarını oda koduyla veya davet linkiyle çağır!</p>

            <div className="room-code-display">
              <span>ODA KODU</span>
              <strong>{activeRoom.room_code}</strong>
              <button
                type="button"
                onClick={() => {
                  const inviteUrl = `${window.location.origin}/?oda=${activeRoom.room_code}`
                  navigator.clipboard.writeText(inviteUrl)
                  alert('Oda davet linki kopyalandı!')
                }}
              >
                🔗 DAVET LİNKİNİ KOPYALA
              </button>
            </div>

            {isHost ? (
              <>
                <label className="game-label">Oyun kategorisi</label>
                <select
                  value={activeRoom.category}
                  onChange={(e) =>
                    updateSettings(
                      e.target.value,
                      activeRoom.total_rounds,
                      activeRoom.turn_duration || 10,
                      activeRoom.cards_per_player ?? 'auto'
                    )
                  }
                >
                  <option>Karışık</option>
                  <option>Meyveler</option>
                  <option>Yiyecekler</option>
                  <option>Renkler</option>
                  <option>Hayvanlar</option>
                  <option>Şehirler</option>
                  <option>Filmler ve Diziler</option>
                  <option>Oyunlar</option>
                  <option>Sporlar</option>
                </select>

                <label className="game-label">Kaç tur oynansın?</label>
                <div className="round-options">
                  {[1, 3, 5, 10].map((number) => (
                    <button
                      type="button"
                      key={number}
                      className={activeRoom.total_rounds === number ? 'round-option selected' : 'round-option'}
                      onClick={() =>
                        updateSettings(
                          activeRoom.category,
                          number,
                          activeRoom.turn_duration || 10,
                          activeRoom.cards_per_player ?? 'auto'
                        )
                      }
                    >
                      {number} Tur
                    </button>
                  ))}
                </div>

                <label className="game-label">Kart atma süresi (tur başına)</label>
                <div className="round-options duration-options">
                  {[5, 10, 15].map((sec) => (
                    <button
                      type="button"
                      key={sec}
                      className={(activeRoom.turn_duration || 10) === sec ? 'round-option selected' : 'round-option'}
                      onClick={() =>
                        updateSettings(
                          activeRoom.category,
                          activeRoom.total_rounds,
                          sec,
                          activeRoom.cards_per_player ?? 'auto'
                        )
                      }
                    >
                      {sec} Saniye
                    </button>
                  ))}
                </div>

                <label className="game-label">Oyuncu başına kart sayısı</label>
                <div className="round-options card-count-options">
                  {[
                    { value: 'auto', label: `Kişi Sayısı (${players.length})` },
                    { value: 'minus_one', label: `Oyuncu - 1 (${Math.max(2, players.length - 1)})` },
                    { value: 3, label: '3 Kart' },
                    { value: 5, label: '5 Kart' },
                    { value: 7, label: '7 Kart' },
                    { value: 10, label: '10 Kart' },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={String(opt.value)}
                      className={(activeRoom.cards_per_player ?? 'auto') === opt.value ? 'round-option selected' : 'round-option'}
                      onClick={() =>
                        updateSettings(
                          activeRoom.category,
                          activeRoom.total_rounds,
                          activeRoom.turn_duration || 10,
                          opt.value
                        )
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p><b>Kategori:</b> {activeRoom.category}</p>
                <p><b>Tur sayısı:</b> {activeRoom.total_rounds}</p>
                <p><b>Kart atma süresi:</b> {activeRoom.turn_duration || 10} saniye</p>
                <p>
                  <b>Kart sayısı:</b>{' '}
                  {(activeRoom.cards_per_player ?? 'auto') === 'auto'
                    ? `Kişi sayısına göre (${players.length})`
                    : activeRoom.cards_per_player === 'minus_one'
                      ? `Oyuncu - 1 (${Math.max(2, players.length - 1)} Kart)`
                      : `${activeRoom.cards_per_player} Kart`}
                </p>
              </>
            )}

            <label className="game-label">Oyuncular ({players.length})</label>

            <div className="lobby-player-list">
              {players.map((player) => (
                <div className="lobby-player" key={player.id}>
                  <div className="player-identity">
                    <Avatar avatarId={player.avatar} size={32} />
                    <span>{player.player_name}</span>
                  </div>
                  <div className="player-badges">
                    {player.is_host && <b>👑 Yönetici</b>}
                    {player.id === currentPlayerId && <small>Sen</small>}
                    {isHost && player.id !== currentPlayerId && (
                      <button
                        type="button"
                        className="kick-button"
                        onClick={() => kickPlayer(player.id)}
                        disabled={kickLoadingId === player.id}
                        title="Oyuncuyu odadan at"
                      >
                        {kickLoadingId === player.id ? '...' : 'At'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {errorMessage && (
              <p className="error-message">{errorMessage}</p>
            )}

            {isHost ? (
              <>
                <p className="game-note">
                  {players.length < 3
                    ? `Oyunu başlatmak için ${3 - players.length} oyuncu daha gerekli.`
                    : 'Herkes hazırsa oyunu başlatabilirsin!'}
                </p>

                <button
                  className="primary modal-button"
                  onClick={startGame}
                  disabled={players.length < 3 || startLoading}
                >
                  {startLoading ? 'BAŞLATILIYOR...' : '🎮 OYUNU BAŞLAT'}
                </button>
              </>
            ) : (
              <p className="game-note">
                Yönetici oyunu başlatana kadar burada bekle. 💜
              </p>
            )}

            <button
              className="secondary modal-button"
              onClick={() => setShowLeaveConfirm(true)}
              disabled={leaveLoading}
            >
              {leaveLoading ? 'AYRILINIYOR...' : '🚪 LOBİDEN AYRIL'}
            </button>

            {discordButton}
          </div>
        </div>
      )}

      {activeRoom && activeRoom.status === 'playing' && (
        <section className="game-screen">
          <div className="game-topbar">
            <div className="game-topbar-info">
              <div className="game-pill">Oda: <b>#{activeRoom.room_code}</b></div>
              <div className="game-pill">Kategori: <b>{activeRoom.category}</b></div>
              <div className="game-pill">Tur: <b>{activeRoom.current_round || 1} / {activeRoom.total_rounds}</b></div>
            </div>

            <button
              className="secondary"
              onClick={() => setShowLeaveConfirm(true)}
              disabled={leaveLoading}
            >
              {leaveLoading ? 'AYRILINIYOR...' : '🚪 OYUNDAN AYRIL'}
            </button>
          </div>

          <div className="game-layout">
            <aside className="room-panel">
              <h3>👥 Odadaki Oyuncular ({players.length})</h3>
              <p className="game-note">
                Herkes aynı odada. İlk tüm kartlarını eşleyen BOM! yapar.
              </p>

              <div className="game-player-list">
                {players.map((player) => {
                  const isTurn = player.id === currentTurnPlayerId
                  return (
                    <div
                      className={`game-player-card${player.id === currentPlayerId ? ' is-self' : ''}${isTurn ? ' is-turn' : ''}${player.is_bot ? ' is-bot' : ''}`}
                      key={player.id}
                    >
                      <div className="player-identity">
                        <Avatar avatarId={player.avatar} size={38} />
                        <div className="game-player-meta">
                          <span className="game-player-name">
                            {player.is_bot ? '🤖 ' : player.is_host ? '👑 ' : ''}
                            {player.player_name}
                            {player.is_bot ? ' (Bot)' : player.id === currentPlayerId ? ' (Sen)' : ''}
                          </span>
                          <span className={`game-player-sub${isTurn ? ' turn-active-text' : ''}`}>
                            {player.is_bot
                              ? isTurn
                                ? '🤖 Bot kart atıyor...'
                                : '🤖 Bot (Otomatik)'
                              : isTurn
                                ? player.id === currentPlayerId
                                  ? '🎯 Sıra sende!'
                                  : '🎯 Sıra bunda'
                                : '⏳ Sıra bekliyor'}
                          </span>
                        </div>
                      </div>
                      <div className="game-player-right">
                        <span className="game-player-score">{player.score || 0} Puan</span>
                        {isHost && !player.is_bot && player.id !== currentPlayerId && (
                          <button
                            type="button"
                            className="kick-button"
                            onClick={() => kickPlayer(player.id)}
                            disabled={kickLoadingId === player.id}
                            title="Oyuncuyu odadan at"
                          >
                            {kickLoadingId === player.id ? '...' : 'At'}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </aside>

            <div className="board-panel">
              {(() => {
                const adjustedNow = nowMs + serverOffsetMs
                const bomRevealUntil = activeRoom.game_state?.bom_reveal_until || 0
                const bomRevealLeftMs = Math.max(0, bomRevealUntil - adjustedNow)

                const countdownUntil = activeRoom.game_state?.countdown_until || 0
                const countdownLeftMs = Math.max(0, countdownUntil - adjustedNow)
                const countdownSeconds = Math.ceil(countdownLeftMs / 1000)

                const turnDurationMs = (activeRoom.turn_duration || 10) * 1000
                const turnDeadline = activeRoom.game_state?.turn_deadline || 0
                const turnLeftMs = Math.max(0, turnDeadline - adjustedNow)
                const turnSecondsLeft = Math.ceil(turnLeftMs / 1000)
                const turnPercent = Math.min(100, Math.max(0, (turnLeftMs / turnDurationMs) * 100))

                if (bomRevealLeftMs > 0 && activeRoom.last_round_winner) {
                  const winner = activeRoom.last_round_winner
                  return (
                    <div className="bom-reveal-box" key={`bom-${winner.round}`}>
                      <p className="eyebrow round-intro-badge">💥 BOM YAPILDI!</p>
                      <div className="bom-winner-avatar">
                        <Avatar avatarId={winner.player_avatar} size={92} />
                      </div>
                      <h2 className="bom-winner-title">
                        {winner.player_name} Turu Kazandı!
                      </h2>
                      <p className="bom-winner-sub">
                        {winner.card_visual} {winner.card_name} setini tamamladı • <b>+10 Puan</b>
                      </p>
                      {activeRoom.game_state?.round_notice && (
                        <div className="round-winner-banner">
                          {activeRoom.game_state.round_notice}
                        </div>
                      )}
                      <p className="game-note">
                        Birazdan {activeRoom.current_round}. tur başlıyor...
                      </p>
                    </div>
                  )
                }

                if (countdownLeftMs > 0) {
                  return (
                    <div className="countdown-box" key={`cd-${activeRoom.current_round}`}>
                      <p className="eyebrow round-intro-badge">
                        🎯 {activeRoom.current_round || 1}. TUR BAŞLIYOR
                      </p>
                      <div className="countdown-number" key={countdownSeconds}>
                        {countdownSeconds}
                      </div>
                      <p className="game-note">Kartlar dağıtılıyor, hazır ol! 🃏</p>
                    </div>
                  )
                }

                return (
                  <>
                    <div className="round-intro-banner" key={`round-${activeRoom.current_round}`}>
                      🎯 {activeRoom.current_round || 1}. TUR • {isMyTurn ? 'SIRA SENDE! Kartını seçip gönder.' : `Sıra: ${currentTurnPlayer?.player_name || '...'}`}
                    </div>

                    <div className="turn-timer-box">
                      <div className="turn-timer-header">
                        <span>
                          {isMyTurn
                            ? '🎯 Senin Sıran — Kalan Süre'
                            : `⏳ ${currentTurnPlayer?.player_name || 'Oyuncu'} kart seçiyor`}
                        </span>
                        <b className={turnSecondsLeft <= 3 ? 'timer-urgent' : ''}>
                          {turnSecondsLeft} sn
                        </b>
                      </div>
                      <div className="turn-timer-track">
                        <div
                          className={`turn-timer-fill${turnSecondsLeft <= 3 ? ' urgent' : ''}`}
                          style={{ width: `${turnPercent}%` }}
                        />
                      </div>
                    </div>

                    <h2>🃏 Kartların</h2>
                    {activeRoom.game_state?.round_notice && (
                      <div className="round-winner-banner">
                        🔄 {activeRoom.game_state.round_notice}
                      </div>
                    )}
                    <p className="game-note">
                      {isMyTurn
                        ? 'Bir kart seçip sıradaki oyuncuya gönder. Elindeki tüm kartlar aynı olduğunda BOM! butonuna bas!'
                        : 'Sıranın sana gelmesini bekle. Elindeki tüm kartlar aynıysa BOM! butonuna basabilirsin.'}
                    </p>

                    {validHand.length === 0 ? (
                      <p className="game-note">Kartların yükleniyor...</p>
                    ) : (
                      <div className="cards-grid">
                        {validHand.map((card) => {
                          const isSelected = selectedCardId === card.id

                          return (
                            <button
                              type="button"
                              key={card.id}
                              className={`card-tile${isSelected ? ' selected' : ''}`}
                              disabled={!isMyTurn || passLoading || bomLoading}
                              onClick={() => setSelectedCardId(card.id)}
                            >
                              <div className="card-tile-visual">{card.visual}</div>
                              <span className="card-tile-name">{card.name}</span>
                              {isSelected && <div className="card-tile-tag">✓ SEÇİLDİ</div>}
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {errorMessage && (
                      <p className="error-message">{errorMessage}</p>
                    )}

                    {passMessage && (
                      <p className="game-note">{passMessage}</p>
                    )}

                    <div className="game-actions-row">
                      <button
                        className="primary"
                        onClick={submitPass}
                        disabled={!isMyTurn || !selectedCardId || passLoading || validHand.length === 0}
                      >
                        {passLoading
                          ? 'GÖNDERİLİYOR...'
                          : isMyTurn
                            ? '🃏 SEÇİLEN KARTI GÖNDER'
                            : `⏳ SIRA: ${currentTurnPlayer?.player_name || '...'}`}
                      </button>

                      <button
                        type="button"
                        className={`bom-button${canBom ? ' ready' : ''}`}
                        onClick={claimBom}
                        disabled={!canBom || bomLoading}
                      >
                        {bomLoading
                          ? 'BOM KONTROL EDİLİYOR...'
                          : canBom
                            ? '💥 BOM! (+10 PUAN)'
                            : '💥 BOM! (Tüm kartlar aynı olmalı)'}
                      </button>
                    </div>
                  </>
                )
              })()}
            </div>
          </div>
        </section>
      )}

      {activeRoom && activeRoom.status === 'finished' && (
        <section className="scoreboard-screen">
          <div className="scoreboard-card">
            <div className="modal-fruit">🏆</div>
            <h2>Oyun Bitti — Skor Tablosu</h2>
            {activeRoom.last_round_winner && (
              <p className="game-note">
                Son Tur Kazananı: <b>{activeRoom.last_round_winner.player_name}</b> (+10 Puan)
              </p>
            )}

            <div className="scoreboard-list">
              {sortedPlayers.map((player, index) => (
                <div
                  className={`score-row${index === 0 ? ' winner' : ''}`}
                  key={player.id}
                >
                  <div className="player-identity">
                    <span className="score-rank">{index === 0 ? '👑 1.' : `${index + 1}.`}</span>
                    <Avatar avatarId={player.avatar} size={34} />
                    <span>
                      {player.player_name}
                      {player.id === currentPlayerId ? ' (Sen)' : ''}
                    </span>
                  </div>
                  <b>{player.score || 0} Puan</b>
                </div>
              ))}
            </div>

            {isHost && (
              <button
                className="primary modal-button"
                onClick={resetRoom}
              >
                🔄 TEKRAR OYNA (LOBİYE DÖN)
              </button>
            )}

            <button
              className="secondary modal-button"
              onClick={leaveRoom}
            >
              ANA EKRANA DÖN
            </button>

            {discordButton}
          </div>
        </section>
      )}

      {showLeaveConfirm && (
        <div className="modal-backdrop confirm-backdrop">
          <div className="modal confirm-modal">
            <div className="modal-fruit">🚪</div>
            <h2>Oyundan ayrılmak istiyor musun?</h2>
            <p>Emin misin? Ayrılırsan mevcut oturumdan çıkacaksın.</p>

            <div className="confirm-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setShowLeaveConfirm(false)}
                disabled={leaveLoading}
              >
                Hayır, Kal
              </button>
              <button
                type="button"
                className="primary confirm-yes"
                onClick={leaveRoom}
                disabled={leaveLoading}
              >
                {leaveLoading ? 'Ayrılınıyor...' : 'Evet, Ayrıl'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default App
