import { supabase } from '../lib/supabase'

// Profiles are created by the on_auth_user_created database trigger, so the
// client never inserts them — it only reads and updates its own row.
const toAppUser = (authUser, profile) => ({
  id: authUser.id,
  email: authUser.email,
  full_name: profile?.full_name || authUser.user_metadata?.name || authUser.email.split('@')[0],
  role: profile?.role ?? 'customer',
  avatar_url: profile?.avatar_url ?? null,
  phone: profile?.phone ?? null,
  address: profile?.address ?? {},
})

const fetchProfile = async (userId) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, avatar_url, role, address')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data
}

const authService = {
  async login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)

    const profile = await fetchProfile(data.user.id)
    return { user: toAppUser(data.user, profile), session: data.session }
  },

  async signup({ email, password, name, full_name }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name: full_name || name } },
    })
    if (error) throw new Error(error.message)

    // With email confirmation on there is no session yet, so there is nothing
    // to read back — the profile row already exists via the signup trigger.
    if (!data.session) {
      return { user: null, needsEmailConfirmation: true, message: 'Check your email to confirm your account' }
    }

    const profile = await fetchProfile(data.user.id)
    return { user: toAppUser(data.user, profile), needsEmailConfirmation: false }
  },

  async getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser()
    // A visitor who has never signed in has no stored session, and getUser()
    // reports that as AuthSessionMissingError. That is the normal signed-out
    // state, not a failure worth surfacing to the user.
    if (error) {
      if (error.name === 'AuthSessionMissingError' || /session missing/i.test(error.message)) {
        return null
      }
      throw new Error(error.message)
    }
    if (!user) return null

    const profile = await fetchProfile(user.id)
    return toAppUser(user, profile)
  },

  async updateProfile(updates) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('You must be signed in to update your profile')

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: updates.full_name,
        phone: updates.phone,
        avatar_url: updates.avatar_url,
        address: updates.address,
      })
      .eq('id', user.id)
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },

  async forgotPassword(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw new Error(error.message)
    return { message: 'Password reset link sent to your email' }
  },

  async resetPassword(newPassword) {
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw new Error(error.message)
    return { message: 'Password updated' }
  },

  async googleLogin() {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) throw new Error(error.message)
    return data
  },

  async logout() {
    const { error } = await supabase.auth.signOut()
    if (error) throw new Error(error.message)
  },

  onAuthStateChange(callback) {
    return supabase.auth.onAuthStateChange(callback)
  },
}

export default authService
