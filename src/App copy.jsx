
import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import './App.css'

function App() {
  const [showRoom, setShowRoom] = useState(false)
  const [roomMode, setRoomMode] = useState('create')
  const [roomCode, setRoomCode] = useState('')
  const [playerName, setPlayerName] = useState('')
  const [category, setCategory] = useState('Karışık')
  const [rounds, setRounds] = useState('5')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [activeRoom, setActiveRoom] = useState(null)
  const [currentPlayerId, setCurrentPlayerId] = useState(null)
  const [players, setPlayers] = useState([])

  const discordLink = 'https://discord.gg/gora'

  const openRoom = (mode) => {
    setRoomMode(mode)
    setPlayerName('')
    setRoomCode('')
    setCategory('Karışık')
    setRounds('5')
    setErrorMessage('')
    setShowRoom(true)
  }

  const fetchPlayers = async (roomId) => {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true })

    if (!error) setPlayers(data || [])
  }

  useEffect(() => {
    if (!activeRoom) return

    fetchPlayers(activeRoom.id)

    const channel = supabase
      .channel(`room-${activeRoom.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'players',
          filter: `room_id=eq.${activeRoom.id}`,
        },
        () => fetchPlayers(activeRoom.id)
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [activeRoom])

  const handleContinue = async () => {
    if (!playerName.trim()) {
      setErrorMessage('Lütfen oyuncu adını yaz!')
      return
    }

    if (roomMode === 'join' && !roomCode.trim()) {
      setErrorMessage('Lütfen oda kodunu yaz!')
      return
    }

    setLoading(true)
    setErrorMessage('')

    try {
      const playerId = crypto.randomUUID()

      if (roomMode === 'create') {
        const newRoomCode = String(
          Math.floor(100000 + Math.random() * 900000)
        )

        const { data: room, error: roomError } = await supabase
          .from('rooms')
          .insert({
            room_code: newRoomCode,
            host_player_id: playerId,
            category,
            total_rounds: Number(rounds),
          })
          .select()
          .single()

        if (roomError) throw roomError

        const { error: playerError } = await supabase
          .from('players')
          .insert({
            id: playerId,
            room_id: room.id,
            player_name: playerName.trim(),
            is_host: true,
          })

        if (playerError) {
          await supabase.from('rooms').delete().eq('id', room.id)
          throw playerError
        }

        setCurrentPlayerId(playerId)
        setActiveRoom(room)
        setShowRoom(false)
      } else {
        const cleanCode = roomCode.trim()

        const { data: room, error: roomError } = await supabase
          .from('rooms')
          .select('*')
          .eq('room_code', cleanCode)
          .eq('status', 'waiting')
          .maybeSingle()

        if (roomError) throw roomError

        if (!room) {
          throw new Error('Bu kodla bekleyen bir oda bulunamadı.')
        }

        const { error: playerError } = await supabase
          .from('players')
          .insert({
            id: playerId,
            room_id: room.id,
            player_name: playerName.trim(),
            is_host: false,
          })

        if (playerError) throw playerError

        setCurrentPlayerId(playerId)
        setActiveRoom(room)
        setShowRoom(false)
      }
    } catch (error) {
      console.error('Oda işlemi hatası:', error)
      setErrorMessage(error.message || 'Bir hata oluştu. Tekrar dene.')
    } finally {
      setLoading(false)
    }
  }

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

      <section className="hero">
        <div className="sparkle">✦ ✧ ✦</div>
        <div className="fruit">🍓 🍇 🍐 🍎 🍉</div>

        <p className="eyebrow">GORA ETKİNLİKLERİ SUNAR</p>
        <h1>Hazır mısın?<br /><span>BOM!</span></h1>

        <p className="description">
          Kartlarını topla, arkadaşlarına kart uzat
          ve aynı kartları tamamlayarak kazan!
        </p>

        <div className="actions">
          <button className="primary" onClick={() => openRoom('create')}>
            ✦ ODA OLUŞTUR
          </button>
          <button className="secondary" onClick={() => openRoom('join')}>
            ODAYA KATIL →
          </button>
        </div>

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

      {showRoom && (
        <div className="modal-backdrop">
          <div className="modal">
            <button className="close" onClick={() => setShowRoom(false)}>×</button>

            <div className="modal-fruit">🍓</div>
            <h2>{roomMode === 'create' ? 'Oda oluştur' : 'Odaya katıl'}</h2>
            <p>Önce oyuncu adını belirle.</p>

            <input
              placeholder="Oyuncu adın"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
            />

            {roomMode === 'create' && (
              <>
                <label className="game-label">Oyun kategorisi</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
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
                  {['1', '3', '5', '10'].map((number) => (
                    <button
                      type="button"
                      key={number}
                      className={rounds === number ? 'round-option selected' : 'round-option'}
                      onClick={() => setRounds(number)}
                    >
                      {number} Tur
                    </button>
                  ))}
                </div>

                <p className="game-note">
                  Her turun birincisi 10 puan kazanır. Oyun sonunda skor tablosu açılır.
                </p>
              </>
            )}

            {roomMode === 'join' && (
              <input
                placeholder="6 haneli oda kodu"
                value={roomCode}
                maxLength={6}
                onChange={(e) => setRoomCode(e.target.value.replace(/\D/g, ''))}
              />
            )}

            {errorMessage && (
              <p className="error-message">{errorMessage}</p>
            )}

            <button
              className="primary modal-button"
              onClick={handleContinue}
              disabled={loading}
            >
              {loading
                ? 'BEKLE...'
                : roomMode === 'create'
                  ? 'ODA OLUŞTUR'
                  : 'ODAYA KATIL'}
            </button>

            {discordButton}
          </div>
        </div>
      )}

      {activeRoom && (
        <div className="modal-backdrop">
          <div className="modal lobby-modal">
            <div className="modal-fruit">🎮</div>
            <h2>Oyun lobisi</h2>
            <p>Arkadaşlarını oda koduyla davet et!</p>

            <div className="room-code-display">
              <span>ODA KODU</span>
              <strong>{activeRoom.room_code}</strong>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(activeRoom.room_code)
                  alert('Oda kodu kopyalandı!')
                }}
              >
                KODU KOPYALA
              </button>
            </div>

            <p><b>Kategori:</b> {activeRoom.category}</p>
            <p><b>Tur sayısı:</b> {activeRoom.total_rounds}</p>

            <label className="game-label">Oyuncular ({players.length})</label>

            <div className="lobby-player-list">
              {players.map((player) => (
                <div className="lobby-player" key={player.id}>
                  <span>👤 {player.player_name}</span>
                  {player.is_host && <b>👑 Yönetici</b>}
                  {player.id === currentPlayerId && <small>Sen</small>}
                </div>
              ))}
            </div>

            <p className="game-note">
              {currentPlayerId === activeRoom.host_player_id
                ? 'Arkadaşların katıldığında burada görünecek. Oyun başlatma sistemini sıradaki aşamada ekleyeceğiz.'
                : 'Yönetici oyunu başlattığında burada göreceksin.'}
            </p>

            <button
              className="primary modal-button"
              onClick={() => {
                setActiveRoom(null)
                setPlayers([])
                setCurrentPlayerId(null)
              }}
            >
              LOBİDEN AYRIL
            </button>

            {discordButton}
          </div>
        </div>
      )}
    </main>
  )
}

export default App
