import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mail,
    Lock,
    User,
    ArrowRight,
    ArrowLeft,
    Sparkles,
    AlertCircle,
    CheckCircle2,
    Loader2,
    Phone,
    ShieldCheck,
    KeyRound
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { sendOTP, verifyOTP } from '../../services/twoFactorService';

const OTP_LENGTH = 6;

const AuthPage = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successMsg, setSuccessMsg] = useState('');

    // 2FA state
    // step: 'credentials' | 'phone' | 'otp'
    const [step, setStep] = useState('credentials');
    const [phone, setPhone] = useState('');
    const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(''));
    const [resendCooldown, setResendCooldown] = useState(0);
    const otpRefs = useRef([]);

    const { validateLogin, validateSignup, completeTwoFactor, cancelPendingAuth, signup } = useAuth();

    // Resend cooldown timer
    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    // ── Step 1: Validate credentials ───────────────────────────────────────
    const handleCredentialsSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccessMsg('');

        if (!isLogin && password !== confirmPassword) {
            setError("Passwords don't match");
            return;
        }

        setIsSubmitting(true);
        try {
            let result;
            if (isLogin) {
                result = await validateLogin(email, password);
                if (!result.success) {
                    setError(result.message);
                } else {
                    // For login, move to phone step for 2FA
                    setStep('phone');
                    setError('');
                }
            } else {
                // For signup, use direct signup (skip 2FA for demo)
                result = await signup(email, name, password);
                if (!result.success) {
                    setError(result.message);
                } else {
                    // Signup successful - user is now logged in
                    setSuccessMsg('Account created successfully!');
                    // Redirect will happen via AuthContext
                }
            }
        } catch (err) {
            setError("Something went wrong. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    // ── Step 2: Send OTP ───────────────────────────────────────────────────
    const handlePhoneSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Basic validation: must start with + and have digits
        const cleanPhone = phone.trim();
        if (!/^\+\d{10,15}$/.test(cleanPhone)) {
            setError('Enter a valid phone number with country code (e.g. +919136147222)');
            return;
        }

        setIsSubmitting(true);
        try {
            await sendOTP(cleanPhone);
            setStep('otp');
            setOtpDigits(Array(OTP_LENGTH).fill(''));
            setResendCooldown(30);
            setError('');
        } catch (err) {
            setError(err.message || 'Failed to send OTP. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // ── Step 3: Verify OTP ────────────────────────────────────────────────
    const handleOTPSubmit = async (e) => {
        e?.preventDefault();
        setError('');

        const code = otpDigits.join('');
        if (code.length !== OTP_LENGTH) {
            setError('Please enter the full 6-digit code');
            return;
        }

        setIsSubmitting(true);
        try {
            await verifyOTP(phone.trim(), code);

            // OTP verified → finalize auth session
            const result = completeTwoFactor();
            if (result.success) {
                setSuccessMsg(isLogin ? "Welcome back!" : "Account created successfully!");
            } else {
                setError(result.message || 'Authentication failed');
            }
        } catch (err) {
            setError(err.message || 'Invalid OTP. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // ── Resend OTP ────────────────────────────────────────────────────────
    const handleResendOTP = async () => {
        if (resendCooldown > 0) return;
        setError('');
        setIsSubmitting(true);
        try {
            await sendOTP(phone.trim());
            setResendCooldown(30);
            setOtpDigits(Array(OTP_LENGTH).fill(''));
            setSuccessMsg('OTP resent successfully!');
            setTimeout(() => setSuccessMsg(''), 3000);
        } catch (err) {
            setError(err.message || 'Failed to resend OTP');
        } finally {
            setIsSubmitting(false);
        }
    };

    // ── OTP input helpers ─────────────────────────────────────────────────
    const handleOtpChange = (index, value) => {
        if (!/^\d*$/.test(value)) return; // digits only
        const newDigits = [...otpDigits];
        newDigits[index] = value.slice(-1);
        setOtpDigits(newDigits);

        // Auto-focus next input
        if (value && index < OTP_LENGTH - 1) {
            otpRefs.current[index + 1]?.focus();
        }

        // Auto-submit when all digits filled
        if (newDigits.every(d => d !== '') && newDigits.join('').length === OTP_LENGTH) {
            setTimeout(() => {
                handleOTPSubmit();
            }, 150);
        }
    };

    const handleOtpKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
            otpRefs.current[index - 1]?.focus();
        }
    };

    const handleOtpPaste = (e) => {
        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
        if (pasted.length > 0) {
            const newDigits = [...otpDigits];
            for (let i = 0; i < pasted.length; i++) {
                newDigits[i] = pasted[i];
            }
            setOtpDigits(newDigits);
            const nextIndex = Math.min(pasted.length, OTP_LENGTH - 1);
            otpRefs.current[nextIndex]?.focus();
            e.preventDefault();
        }
    };

    // ── Back / tab switch helpers ──────────────────────────────────────────
    const handleBack = () => {
        setError('');
        setSuccessMsg('');
        if (step === 'otp') {
            setStep('phone');
        } else if (step === 'phone') {
            cancelPendingAuth();
            setStep('credentials');
        }
    };

    const handleTabSwitch = (toLogin) => {
        setIsLogin(toLogin);
        setStep('credentials');
        setError('');
        setSuccessMsg('');
        setPhone('');
        setOtpDigits(Array(OTP_LENGTH).fill(''));
        cancelPendingAuth();
    };

    // ── Step indicator ────────────────────────────────────────────────────
    const steps = [
        { key: 'credentials', label: 'Credentials', icon: Lock },
        { key: 'phone', label: 'Phone', icon: Phone },
        { key: 'otp', label: 'Verify', icon: ShieldCheck },
    ];
    const currentStepIndex = steps.findIndex(s => s.key === step);

    return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 dark:from-charcoal-950 dark:via-navy-950 dark:to-charcoal-950 relative overflow-hidden">

            {/* Background Decorative Elements */}
            <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] bg-cyan-500/10 blur-[120px] rounded-full" />
            <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md z-10"
            >
                {/* Logo Section */}
                <div className="flex flex-col items-center mb-8">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mb-4 shadow-lg shadow-cyan-500/20">
                        <Sparkles className="w-7 h-7 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-gradient mb-2">Exportify</h1>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Empowering Global Trade with Intelligence</p>
                </div>

                <div className="glass p-8 rounded-3xl border border-white/20 shadow-2xl">

                    {/* Step Progress Indicator */}
                    <div className="flex items-center justify-center gap-2 mb-6">
                        {steps.map((s, i) => {
                            const Icon = s.icon;
                            const isActive = i === currentStepIndex;
                            const isComplete = i < currentStepIndex;
                            return (
                                <React.Fragment key={s.key}>
                                    {i > 0 && (
                                        <div className={`h-[2px] w-8 rounded-full transition-all duration-300 ${isComplete ? 'bg-cyan-500' : 'bg-gray-200 dark:bg-white/10'}`} />
                                    )}
                                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 ${
                                        isActive
                                            ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 ring-1 ring-cyan-500/30'
                                            : isComplete
                                                ? 'bg-green-500/10 text-green-600 dark:text-green-400'
                                                : 'text-gray-400 dark:text-gray-500'
                                    }`}>
                                        {isComplete ? (
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                        ) : (
                                            <Icon className="w-3.5 h-3.5" />
                                        )}
                                        <span className="hidden sm:inline">{s.label}</span>
                                    </div>
                                </React.Fragment>
                            );
                        })}
                    </div>

                    {/* Tab Switcher — only on credentials step */}
                    {step === 'credentials' && (
                        <div className="flex p-1 bg-gray-100 dark:bg-white/5 rounded-2xl mb-8">
                            <button
                                onClick={() => handleTabSwitch(true)}
                                className={`flex-1 py-2.5 text-sm font-medium rounded-xl transition-all duration-300 ${isLogin ? 'bg-white dark:bg-white/10 text-cyan-600 dark:text-cyan-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
                            >
                                Sign In
                            </button>
                            <button
                                onClick={() => handleTabSwitch(false)}
                                className={`flex-1 py-2.5 text-sm font-medium rounded-xl transition-all duration-300 ${!isLogin ? 'bg-white dark:bg-white/10 text-cyan-600 dark:text-cyan-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
                            >
                                Sign Up
                            </button>
                        </div>
                    )}

                    {/* Back button — phone & OTP steps */}
                    {step !== 'credentials' && (
                        <button
                            type="button"
                            onClick={handleBack}
                            className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors mb-5"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Back</span>
                        </button>
                    )}

                    <AnimatePresence mode="wait">
                        {/* ─── STEP 1: CREDENTIALS ───────────────────────────── */}
                        {step === 'credentials' && (
                            <motion.form
                                key="credentials"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ duration: 0.25 }}
                                onSubmit={handleCredentialsSubmit}
                                className="space-y-5"
                            >
                                <AnimatePresence mode="wait">
                                    {!isLogin && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="space-y-2"
                                        >
                                            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 ml-1">Full Name</label>
                                            <div className="relative group">
                                                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-cyan-500 transition-colors" />
                                                <input
                                                    type="text"
                                                    value={name}
                                                    onChange={(e) => setName(e.target.value)}
                                                    required={!isLogin}
                                                    placeholder="John Doe"
                                                    className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-charcoal-950/50 border border-gray-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30 transition-all"
                                                />
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 ml-1">Email Address</label>
                                    <div className="relative group">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-cyan-500 transition-colors" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                            placeholder="name@company.com"
                                            className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-charcoal-950/50 border border-gray-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30 transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 ml-1">Password</label>
                                    <div className="relative group">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-cyan-500 transition-colors" />
                                        <input
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                            placeholder="••••••••"
                                            className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-charcoal-950/50 border border-gray-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30 transition-all"
                                        />
                                    </div>
                                </div>

                                <AnimatePresence>
                                    {!isLogin && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="space-y-2"
                                        >
                                            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 ml-1">Confirm Password</label>
                                            <div className="relative group">
                                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-cyan-500 transition-colors" />
                                                <input
                                                    type="password"
                                                    value={confirmPassword}
                                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                                    required={!isLogin}
                                                    placeholder="••••••••"
                                                    className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-charcoal-950/50 border border-gray-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30 transition-all"
                                                />
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {error && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="flex items-center gap-2 text-xs text-red-500 bg-red-500/5 p-3 rounded-xl border border-red-500/10"
                                    >
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        <span>{error}</span>
                                    </motion.div>
                                )}

                                {successMsg && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="flex items-center gap-2 text-xs text-green-500 bg-green-500/5 p-3 rounded-xl border border-green-500/10"
                                    >
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        <span>{successMsg}</span>
                                    </motion.div>
                                )}

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold text-sm shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 transform active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <>
                                            <span>{isLogin ? 'Continue' : 'Continue'}</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </>
                                    )}
                                </button>

                                <div className="text-center pt-2">
                                    <button
                                        type="button"
                                        onClick={() => handleTabSwitch(!isLogin)}
                                        className="text-xs text-gray-500 dark:text-gray-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
                                    >
                                        {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                                    </button>
                                </div>
                            </motion.form>
                        )}

                        {/* ─── STEP 2: PHONE NUMBER ──────────────────────────── */}
                        {step === 'phone' && (
                            <motion.form
                                key="phone"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.25 }}
                                onSubmit={handlePhoneSubmit}
                                className="space-y-5"
                            >
                                <div className="text-center mb-2">
                                    <div className="w-14 h-14 rounded-full bg-cyan-500/10 flex items-center justify-center mx-auto mb-3">
                                        <Phone className="w-7 h-7 text-cyan-500" />
                                    </div>
                                    <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Two-Factor Authentication</h2>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Enter your phone number to receive a verification code via SMS</p>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 ml-1">Phone Number</label>
                                    <div className="relative group">
                                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-cyan-500 transition-colors" />
                                        <input
                                            type="tel"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            required
                                            placeholder="+919136147222"
                                            autoFocus
                                            className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-charcoal-950/50 border border-gray-200 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30 transition-all"
                                        />
                                    </div>
                                    <p className="text-[11px] text-gray-400 dark:text-gray-500 ml-1">Include country code (e.g. +91 for India, +1 for US)</p>
                                </div>

                                {error && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="flex items-center gap-2 text-xs text-red-500 bg-red-500/5 p-3 rounded-xl border border-red-500/10"
                                    >
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        <span>{error}</span>
                                    </motion.div>
                                )}

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold text-sm shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 transform active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <>
                                            <span>Send Verification Code</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </>
                                    )}
                                </button>
                            </motion.form>
                        )}

                        {/* ─── STEP 3: OTP VERIFICATION ──────────────────────── */}
                        {step === 'otp' && (
                            <motion.form
                                key="otp"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.25 }}
                                onSubmit={handleOTPSubmit}
                                className="space-y-5"
                            >
                                <div className="text-center mb-2">
                                    <div className="w-14 h-14 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-3">
                                        <KeyRound className="w-7 h-7 text-green-500" />
                                    </div>
                                    <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Enter Verification Code</h2>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                        We sent a 6-digit code to <span className="font-semibold text-cyan-600 dark:text-cyan-400">{phone}</span>
                                    </p>
                                </div>

                                {/* OTP Input Boxes */}
                                <div className="flex justify-center gap-2.5">
                                    {otpDigits.map((digit, index) => (
                                        <input
                                            key={index}
                                            ref={(el) => (otpRefs.current[index] = el)}
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={1}
                                            value={digit}
                                            onChange={(e) => handleOtpChange(index, e.target.value)}
                                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                            onPaste={index === 0 ? handleOtpPaste : undefined}
                                            autoFocus={index === 0}
                                            className={`w-11 h-13 text-center text-lg font-bold rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500 ${
                                                digit
                                                    ? 'border-cyan-400 bg-cyan-500/5 text-cyan-700 dark:text-cyan-300'
                                                    : 'border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-charcoal-950/50 text-gray-800 dark:text-white'
                                            }`}
                                        />
                                    ))}
                                </div>

                                {error && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="flex items-center gap-2 text-xs text-red-500 bg-red-500/5 p-3 rounded-xl border border-red-500/10"
                                    >
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        <span>{error}</span>
                                    </motion.div>
                                )}

                                {successMsg && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="flex items-center gap-2 text-xs text-green-500 bg-green-500/5 p-3 rounded-xl border border-green-500/10"
                                    >
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        <span>{successMsg}</span>
                                    </motion.div>
                                )}

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold text-sm shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 transform active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <>
                                            <ShieldCheck className="w-4 h-4" />
                                            <span>Verify & {isLogin ? 'Sign In' : 'Create Account'}</span>
                                        </>
                                    )}
                                </button>

                                {/* Resend */}
                                <div className="text-center pt-1">
                                    <button
                                        type="button"
                                        onClick={handleResendOTP}
                                        disabled={resendCooldown > 0}
                                        className="text-xs text-gray-500 dark:text-gray-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {resendCooldown > 0
                                            ? `Resend code in ${resendCooldown}s`
                                            : "Didn't receive the code? Resend"}
                                    </button>
                                </div>
                            </motion.form>
                        )}
                    </AnimatePresence>
                </div>
            </motion.div>
        </div>
    );
};

export default AuthPage;
