// "Create login" on the Teachers page: a login for a teacher, with a temporary password. The
// staff-login Edge Function makes it (supabase/functions/staff-login) and checks who asks and for
// whom. When that function cannot be reached the old way is tried, signing up as the teacher. Sign-up is
// closed in Supabase since 23 December 2026, so that ends in "the function did not answer".

import { createClient } from '@supabase/supabase-js'
import { supabase, hasSupabase } from './supabaseClient.js'

const FN = 'staff-login'

/** What the page says for each outcome; {name}, {email} and {error} are filled in by loginSays. */
const SAYS = {
  made: {
    en: 'Login created. {name} can sign in with {email} and the temporary password, then change it from the menu.',
    vi: 'Đã tạo tài khoản. {name} đăng nhập bằng {email} và mật khẩu tạm, rồi đổi mật khẩu trong menu.',
  },
  confirm: {
    en: 'Login created, but Supabase requires email confirmation. Either the teacher confirms via the email they receive, or turn off "Confirm email" under Authentication → Providers → Email.',
    vi: 'Đã tạo tài khoản, nhưng Supabase yêu cầu xác nhận qua email. Giáo viên bấm xác nhận trong email nhận được, hoặc tắt "Confirm email" trong Authentication → Providers → Email.',
  },
  exists: {
    en: 'An account with this email already exists; the teacher can sign in with their existing password.',
    vi: 'Email này đã có tài khoản; giáo viên đăng nhập bằng mật khẩu đang dùng.',
  },
  not_listed: {
    en: 'No active teacher on this page has this email yet. Press Save teacher first, then open the teacher again and create the login.',
    vi: 'Trang này chưa có giáo viên đang làm việc nào dùng email này. Hãy bấm Save teacher trước, rồi mở lại giáo viên đó và tạo tài khoản.',
  },
  head_row: {
    en: 'This teacher is marked Head teacher. Bowen makes a head teacher\'s login with the staff accounts script (Handbook, "Giving someone access").',
    vi: 'Giáo viên này được đánh dấu Head teacher. Tài khoản của trưởng chuyên môn do thầy Bowen tạo (xem Handbook, mục "Giving someone access").',
  },
  not_allowed: {
    en: 'Only an office account or a head teacher can create a login. Sign in again if you are one.',
    vi: 'Chỉ tài khoản văn phòng hoặc trưởng chuyên môn mới tạo được tài khoản. Nếu đúng là bạn, hãy đăng nhập lại.',
  },
  password: {
    en: 'This temporary password cannot be used. Choose one of 6 to 72 characters that is not too simple.',
    vi: 'Không dùng được mật khẩu tạm này. Hãy chọn mật khẩu từ 6 đến 72 ký tự và không quá đơn giản.',
  },
  unreachable: {
    en: 'No login was created: the function that makes logins did not answer. Check the internet connection and try again. If it goes on, ask Bowen to check the staff-login function in Supabase.',
    vi: 'Chưa tạo được tài khoản: chức năng tạo tài khoản không phản hồi. Hãy kiểm tra kết nối mạng rồi thử lại. Nếu vẫn không được, hãy nhờ thầy Bowen kiểm tra chức năng staff-login trong Supabase.',
  },
  failed: { en: 'Could not create the login: {error}', vi: 'Không tạo được tài khoản: {error}' },
}

export function loginSays({ result, error = '' }, { name = '', email = '' }, L) {
  const s = SAYS[result] || SAYS.failed
  return L(s.en, s.vi).replace('{name}', () => name).replace('{email}', () => email).replace('{error}', () => error)
}

// A second client that keeps no session: signing up with the app's own would replace the head teacher's.
const signUpClient = () => createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY,
  { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })

async function bySignUp(email, password, name) {
  const { data, error } = await signUpClient().auth.signUp({ email, password, options: { data: { name } } })
  if (error) {
    // Sign-up is closed, so the function is meant to be there: it is the function that did not answer.
    if (error.code === 'signup_disabled' || /sign-?ups?\b.*(not allowed|disabled)/i.test(error.message)) return { result: 'unreachable' }
    if (error.code === 'user_already_exists' || /already registered/i.test(error.message)) return { result: 'exists' }
    return { result: 'failed', error: error.message }
  }
  if (data.user && !data.session) return { result: data.user.identities?.length === 0 ? 'exists' : 'confirm' }
  return { result: 'made' }
}

/**
 * Makes the login of a teacher whose row is saved on the Teachers page.
 * @returns {Promise<{ result: string, error?: string }>} for loginSays
 */
export async function createLogin({ email, password, name }) {
  if (!hasSupabase) return { result: 'failed', error: 'Logins can only be created when the app is connected to Supabase.' }
  const address = String(email || '').trim().toLowerCase()
  const { error } = await supabase.functions.invoke(FN, { body: { email: address, password } })
  if (!error) return { result: 'made' }
  const status = error.context?.status
  let answer = null
  try { answer = await error.context.json() } catch { /* no answer that can be read */ }
  // The function answered: its no is final, and never a reason to try the other way.
  if (answer?.error) return { result: SAYS[answer.code] ? answer.code : 'failed', error: answer.error }
  // Not deployed: Supabase answers 404 itself, or the browser is not let through to it.
  if (status === 404 || error.name === 'FunctionsFetchError') return bySignUp(address, password, name)
  return { result: 'failed', error: status === 401 ? 'Supabase stopped the request before the staff-login function saw it. Turn Verify JWT off for that function (its README).' : error.message }
}
