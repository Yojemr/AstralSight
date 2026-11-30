export function dashboardFor(user) {
  return user.role === 'admin' ? '/moderacion' : '/mis-fotos'
}
