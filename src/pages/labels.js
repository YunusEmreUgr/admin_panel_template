const labels = {
  'auth.login': 'Giriş yaptı', 'auth.register': 'Kayıt oldu', 'auth.link': 'Sosyal hesap bağladı', 'auth.lockout': 'Hesap geçici kilitlendi',
  'auth.password_reset': 'Şifresini sıfırladı', 'session.reuse_detected': 'Şüpheli oturum kapatıldı', 'account.password_changed': 'Şifresini değiştirdi',
  'account.two_factor_enabled': 'İki adımlı doğrulamayı açtı', 'account.two_factor_disabled': 'İki adımlı doğrulamayı kapattı', 'account.deleted': 'Hesabını sildi',
  'admin.settings': 'Ayarları değiştirdi', 'admin.broadcast': 'Duyuru gönderdi', 'admin.user_enabled': 'Kullanıcıyı açtı', 'admin.user_disabled': 'Kullanıcıyı engelledi',
  'admin.roles': 'Rolleri değiştirdi', 'admin.two_factor_reset': 'İki adımlı doğrulamayı sıfırladı', 'admin.subscription_grant': 'Premium tanımladı',
}
export const actionLabel = (a) => labels[a] ?? a
export const roles = [['Admin', 'Yönetici'], ['Moderator', 'Moderatör'], ['User', 'Kullanıcı'], ['Premium', 'Premium']]
export const roleLabel = (r) => roles.find(([k]) => k === r)?.[1] ?? r
