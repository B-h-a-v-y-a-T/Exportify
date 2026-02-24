// 2FA Service - communicates with the Twilio 2FA backend
const TWO_FA_API = 'http://localhost:5001/api/auth';

export const sendOTP = async (phone) => {
    const response = await fetch(`${TWO_FA_API}/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'Failed to send OTP');
    }

    return data;
};

export const verifyOTP = async (phone, code) => {
    const response = await fetch(`${TWO_FA_API}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || data.message || 'OTP verification failed');
    }

    return data;
};
