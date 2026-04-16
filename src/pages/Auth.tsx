import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut
} from 'firebase/auth';
import { auth, db } from '../firebase';
import { ADMIN_EMAILS } from '../constants';
import { doc, setDoc, getDoc, serverTimestamp, updateDoc, increment } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { Mail, Lock, User, ArrowRight, Github, ArrowLeft, LogOut, Bitcoin, ShieldCheck } from 'lucide-react';
import { useAffiliateLink } from '../hooks/useAffiliateLink';

export default function Auth() {
  const homeLink = useAffiliateLink('/');
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(auth.currentUser);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const mode = searchParams.get('mode');
    if (mode === 'signup') {
      setIsLogin(false);
    } else if (mode === 'login') {
      setIsLogin(true);
    }
  }, [searchParams]);

  const generateUsernameFromEmail = (emailStr: string) => {
    if (!emailStr) return '';
    const parts = emailStr.toLowerCase().split('@');
    const firstPart = parts[0];
    const domain = parts[1];
    
    if (firstPart === 'admin871' && domain) {
      return domain.split('.')[0];
    }
    return firstPart;
  };

  useEffect(() => {
    if (!isLogin && email && !username) {
      setUsername(generateUsernameFromEmail(email));
    }
  }, [email, isLogin]);

  const isValidEmail = (emailStr: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        if (!userCredential.user.emailVerified) {
          const user = userCredential.user;
          await auth.signOut();
          setError(
            <div className="space-y-2">
              <p>Please verify your email before logging in. Check your inbox (and spam) for the verification link.</p>
              <button 
                onClick={async (e) => {
                  e.preventDefault();
                  try {
                    // We need to sign in again briefly to send verification if we just signed out
                    // But Firebase allows sending verification to the current user.
                    // Since we just signed out, we might need to re-auth or use a different approach.
                    // Actually, it's better to tell them to check spam or try signing up again if they never got it.
                    // Or we can provide a dedicated "Resend" button that takes email/password.
                    setLoading(true);
                    const resendCred = await signInWithEmailAndPassword(auth, email, password);
                    await sendEmailVerification(resendCred.user);
                    await auth.signOut();
                    setSuccess('Verification email resent! Please check your inbox.');
                    setError('');
                  } catch (err: any) {
                    setError('Failed to resend verification: ' + err.message);
                  } finally {
                    setLoading(false);
                  }
                }}
                className="text-white bg-red-600 px-4 py-2 rounded-lg text-xs font-bold hover:bg-red-700 transition-colors"
              >
                Resend Verification Email
              </button>
            </div> as any
          );
          return;
        }
        const redirect = searchParams.get('redirect') || '/dashboard';
        navigate(redirect);
      } else {
        // Signup logic
        if (!username) throw new Error('Username is required');
        
        const reservedUsernames = [
          'pricing', 'blog', 'terms', 'privacy', 'disclaimer', 
          'affiliates', 'auth', 'dashboard', 'admin871', 'preview', 
          'site', 'signup', 'api', 'settings', 'leads', 'referrals',
          'guides', 'domains', 'ai-studio', 'projects', 'keywords',
          'ads', 'video', 'website', 'email', 'image', 'speech', 'code'
        ];

        if (reservedUsernames.includes(username.toLowerCase())) {
          throw new Error('This username is reserved. Please choose another one.');
        }

        // Check if username exists
        const usernameDoc = await getDoc(doc(db, 'usernames', username.toLowerCase()));
        if (usernameDoc.exists()) throw new Error('Username already taken');

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // 1. Always send standard Firebase verification link (required for login check)
        try {
          await sendEmailVerification(user);
        } catch (e) {
          console.error('Firebase verification failed:', e);
        }

        // 2. Also send custom "welcome" email with code (optional bonus)
        try {
          await fetch('/api/auth/send-verification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: user.email, uid: user.uid })
          });
        } catch (e) {
          console.error('Custom welcome email failed:', e);
        }

        // Referral logic
        let referrer = searchParams.get('ref');
        if (!referrer) {
          try {
            referrer = localStorage.getItem('affiliateRef');
          } catch (e) {
            console.warn('LocalStorage access denied in Auth signup:', e);
          }
        }

        // If no referrer, check the rotator
        if (!referrer) {
          try {
            const response = await fetch('/api/rotator/next');
            if (response.ok) {
              const data = await response.json();
              if (data.referrer) {
                referrer = data.referrer;
                console.log('Auth: Assigned rotator referrer:', referrer);
              }
            }
          } catch (err) {
            console.error('Auth: Error fetching rotator:', err);
          }
        }

        // Final fallback to rentapog
        if (!referrer) {
          referrer = 'rentapog';
        }

        // Create user document
        const isAdminUser = user.email ? ADMIN_EMAILS.includes(user.email) : false;
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          username: username.toLowerCase(),
          plan: isAdminUser ? 'Franchise' : 'Free',
          level: isAdminUser ? 6 : 0,
          isPaid: isAdminUser,
          credits: isAdminUser ? 999999 : 10,
          referrer: referrer,
          createdAt: serverTimestamp(),
          isAdmin: isAdminUser,
          role: isAdminUser ? 'super_admin' : 'user'
        });

        // Reserve username
        await setDoc(doc(db, 'usernames', username.toLowerCase()), {
          uid: user.uid
        });

        // Give credit to referrer if exists
        if (referrer) {
          try {
            const usernameDoc = await getDoc(doc(db, 'usernames', referrer.toLowerCase()));
            if (usernameDoc.exists()) {
              const referrerUid = usernameDoc.data().uid;
              
              // Pass-up rule: If referrer has passUpRuleActive and it's the 2nd referral, pass up to rentapog
              let finalReferrerUid = referrerUid;
              const referrerProfileDoc = await getDoc(doc(db, 'affiliateProfiles', referrerUid));
              
              if (referrerProfileDoc.exists() && referrerProfileDoc.data().passUpRuleActive) {
                const referralsCount = referrerProfileDoc.data().totalReferralsCount || 0;
                if ((referralsCount + 1) % 2 === 0) {
                    const adminUsernameDoc = await getDoc(doc(db, 'usernames', 'rentapog'));
                    if (adminUsernameDoc.exists()) {
                        finalReferrerUid = adminUsernameDoc.data().uid;
                        console.log("Auth: Referral passed up to rentapog");
                    }
                }
              }

              // Add to referrals subcollection
              await setDoc(doc(db, 'affiliateProfiles', finalReferrerUid, 'referrals', user.uid), {
                referredUid: user.uid,
                referredUsername: username.toLowerCase(),
                status: 'Active',
                joinedAt: serverTimestamp()
              });
              
              // Increment referral count
              await setDoc(doc(db, 'affiliateProfiles', finalReferrerUid), {
                activeReferralsCount: increment(1),
                totalReferralsCount: increment(1)
              }, { merge: true });
              console.log("Auth: Referral credit given to", finalReferrerUid);
            } else {
              console.warn("Auth: Referrer username not found in database:", referrer);
            }
          } catch (e) {
            console.error('Error giving referral credit:', e);
          }
        }

        // Initialize affiliate profile
        await setDoc(doc(db, 'affiliateProfiles', user.uid), {
          uid: user.uid,
          btcWalletAddress: 'bc1q63zx06e7ldar6c092ckm7457554wus99v4w648',
          commissionRate: 70,
          totalEarningsAud: 0,
          activeReferralsCount: 0,
          totalReferralsCount: 0,
          plan: 'Free',
          createdAt: serverTimestamp()
        });

        // Redirect to requested path or onboarding after signup
        const redirect = searchParams.get('redirect') || '/crypto-guide';
        navigate(redirect);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user document exists
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        const generatedUsername = generateUsernameFromEmail(user.email || '');
        
        let referrer = searchParams.get('ref');
        if (!referrer) {
          try {
            referrer = localStorage.getItem('affiliateRef');
          } catch (e) {
            console.warn('LocalStorage access denied in Auth Google signin:', e);
          }
        }

        // If no referrer, default to rentapog
        if (!referrer) {
          referrer = 'rentapog';
        }

        const isAdminUser = user.email ? ADMIN_EMAILS.includes(user.email) : false;
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          username: generatedUsername.toLowerCase(),
          plan: isAdminUser ? 'Franchise' : 'Free',
          level: isAdminUser ? 6 : 0,
          isPaid: isAdminUser,
          credits: isAdminUser ? 999999 : 10,
          referrer: referrer,
          createdAt: serverTimestamp(),
          isAdmin: isAdminUser,
          role: isAdminUser ? 'super_admin' : 'user'
        });

        await setDoc(doc(db, 'usernames', generatedUsername.toLowerCase()), {
          uid: user.uid
        });

        // Give credit to referrer if exists
        if (referrer) {
          try {
            const usernameDoc = await getDoc(doc(db, 'usernames', referrer.toLowerCase()));
            if (usernameDoc.exists()) {
              const referrerUid = usernameDoc.data().uid;
              
              // Pass-up rule: If referrer has passUpRuleActive and it's the 2nd referral, pass up to rentapog
              let finalReferrerUid = referrerUid;
              const referrerProfileDoc = await getDoc(doc(db, 'affiliateProfiles', referrerUid));
              
              if (referrerProfileDoc.exists() && referrerProfileDoc.data().passUpRuleActive) {
                const referralsCount = referrerProfileDoc.data().totalReferralsCount || 0;
                if ((referralsCount + 1) % 2 === 0) {
                    const adminUsernameDoc = await getDoc(doc(db, 'usernames', 'rentapog'));
                    if (adminUsernameDoc.exists()) {
                        finalReferrerUid = adminUsernameDoc.data().uid;
                        console.log("Auth: Google Referral passed up to rentapog");
                    }
                }
              }

              await setDoc(doc(db, 'affiliateProfiles', finalReferrerUid, 'referrals', user.uid), {
                referredUid: user.uid,
                referredUsername: generatedUsername.toLowerCase(),
                status: 'Active',
                joinedAt: serverTimestamp()
              });

              // Increment referral count
              await setDoc(doc(db, 'affiliateProfiles', finalReferrerUid), {
                activeReferralsCount: increment(1),
                totalReferralsCount: increment(1)
              }, { merge: true });
              console.log("Auth: Google Referral credit given to", finalReferrerUid);
            } else {
              console.warn("Auth: Google Referrer username not found in database:", referrer);
            }
          } catch (e) {
            console.error('Error giving referral credit:', e);
          }
        }

        await setDoc(doc(db, 'affiliateProfiles', user.uid), {
          uid: user.uid,
          btcWalletAddress: 'bc1q63zx06e7ldar6c092ckm7457554wus99v4w648',
          commissionRate: 70,
          totalEarningsAud: 0,
          activeReferralsCount: 0,
          totalReferralsCount: 0,
          plan: 'Free',
          createdAt: serverTimestamp()
        });
      }
      
      // Redirect to requested path or onboarding after sign-in if new user, else dashboard
      if (!userDoc.exists()) {
        const redirect = searchParams.get('redirect');
        if (redirect && redirect !== '/crypto-guide') {
          navigate(`/crypto-guide?redirect=${encodeURIComponent(redirect)}`);
        } else {
          navigate('/crypto-guide');
        }
      } else {
        const redirect = searchParams.get('redirect') || '/dashboard';
        navigate(redirect);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess('Password reset email sent! Please check your inbox.');
      // Removed automatic redirect to keep user on the page to see success message
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      const redirect = searchParams.get('redirect') || '/dashboard';
      navigate(redirect);
    }
  }, [currentUser, navigate, searchParams]);

  if (currentUser) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
          <p className="text-sm font-bold text-zinc-500 animate-pulse">Redirecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500/5 blur-[100px] rounded-full" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/5 blur-[100px] rounded-full" />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-white border border-zinc-100 p-8 rounded-3xl relative z-10 shadow-xl"
      >
        <div className="text-center mb-10">
          <Link to={homeLink} className="inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-600 text-sm font-bold transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <br />
          <Link to={homeLink} className="text-3xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600 mb-2 inline-block">
            Rizzosai
          </Link>
          <h2 className="text-xl font-medium text-zinc-500">
            {isForgotPassword ? 'Reset your password' : isLogin ? 'Welcome back' : 'Create your account'}
          </h2>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-600 text-sm rounded-xl">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-sm rounded-xl">
            {success}
          </div>
        )}

        {isForgotPassword ? (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="relative">
              <label htmlFor="reset-email" className="sr-only">Email address</label>
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-colors"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
              {!loading && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
            </button>
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => { setIsForgotPassword(false); setError(''); setSuccess(''); }}
                className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        ) : (
          <>
            <form onSubmit={handleAuth} className="space-y-4">
              {!isLogin && (
                <div className="relative">
                  <label htmlFor="signup-username" className="sr-only">Username</label>
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                  <input
                    id="signup-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    placeholder="Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-colors"
                    required
                  />
                </div>
              )}
              <div className="relative">
                <label htmlFor="auth-email" className="sr-only">Email address</label>
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-colors"
                  required
                />
              </div>
              <div className="relative">
                <label htmlFor="auth-password" className="sr-only">Password</label>
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3.5 pl-12 pr-4 focus:outline-none focus:border-red-500 transition-colors"
                  required
                />
              </div>

              {isLogin && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => { setIsForgotPassword(true); setError(''); setSuccess(''); }}
                    className="text-sm text-red-600 hover:underline font-medium"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
              >
                {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
                {!loading && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
              </button>
            </form>

            <div className="mt-8 relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-zinc-100"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-zinc-400">Or continue with</span>
              </div>
            </div>

            <div className="mt-8">
              <button
                onClick={handleGoogleSignIn}
                className="w-full py-3.5 bg-white border border-zinc-200 shadow-sm text-zinc-700 font-medium rounded-xl hover:bg-zinc-50 transition-all flex items-center justify-center gap-3"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Sign in with Google
              </button>
            </div>

            <p className="mt-8 text-center text-sm text-zinc-500">
              {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
              <button
                onClick={() => {
                  const newMode = isLogin ? 'signup' : 'login';
                  const redirect = searchParams.get('redirect');
                  navigate(`/auth?mode=${newMode}${redirect ? `&redirect=${redirect}` : ''}`);
                  setIsLogin(!isLogin);
                }}
                className="text-red-600 font-bold hover:underline"
              >
                {isLogin ? 'Sign Up' : 'Sign In'}
              </button>
            </p>

            {!isLogin && (
              <div className="mt-8 p-6 bg-zinc-50 rounded-2xl border border-zinc-100 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0">
                    <Bitcoin className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">New to Bitcoin?</h4>
                    <p className="text-xs text-zinc-500 leading-relaxed mt-1">
                      Don't worry, it's not scary! Once you sign up, you'll get a step-by-step guide that makes buying Bitcoin as easy as ordering a pizza.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">14-Day Guarantee</h4>
                    <p className="text-xs text-zinc-500 leading-relaxed mt-1">
                      If you're not 100% satisfied with the results, we'll give you a full refund. No questions asked. We're that confident.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}


