export const AVATARS = [
  // 5 Kız Karikatür Profili
  { id: 'kiz-1', gender: 'kiz', label: 'Neşeli', image: '/avatars/kiz-1.jpg', bg: '#f3e8ff' },
  { id: 'kiz-2', gender: 'kiz', label: 'Gözlüklü', image: '/avatars/kiz-2.jpg', bg: '#fce7f3' },
  { id: 'kiz-3', gender: 'kiz', label: 'Kurdeleli', image: '/avatars/kiz-3.jpg', bg: '#ffedd5' },
  { id: 'kiz-4', gender: 'kiz', label: 'Oyuncu', image: '/avatars/kiz-4.jpg', bg: '#ede9fe' },
  { id: 'kiz-5', gender: 'kiz', label: 'Bereli', image: '/avatars/kiz-5.jpg', bg: '#fef3c7' },

  // 5 Erkek Karikatür Profili
  { id: 'erkek-1', gender: 'erkek', label: 'Şapkalı', image: '/avatars/erkek-1.jpg', bg: '#dbeafe' },
  { id: 'erkek-2', gender: 'erkek', label: 'Gözlüklü', image: '/avatars/erkek-2.jpg', bg: '#d1fae5' },
  { id: 'erkek-3', gender: 'erkek', label: 'Oyuncu', image: '/avatars/erkek-3.jpg', bg: '#e0e7ff' },
  { id: 'erkek-4', gender: 'erkek', label: 'Havalı', image: '/avatars/erkek-4.jpg', bg: '#fef3c7' },
  { id: 'erkek-5', gender: 'erkek', label: 'Bandanalı', image: '/avatars/erkek-5.jpg', bg: '#e0f2fe' },
]

export function Avatar({ avatarId, size = 40 }) {
  const avatar = AVATARS.find((a) => a.id === avatarId) || AVATARS[0]

  return (
    <img
      src={avatar.image}
      alt={avatar.label}
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        objectFit: 'cover',
        flexShrink: 0,
        display: 'block',
        background: avatar.bg,
        border: '2px solid rgba(255,255,255,0.4)',
      }}
    />
  )
}
