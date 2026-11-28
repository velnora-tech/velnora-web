'use client';

import { useState } from 'react';
import TurnstileWidget from '@/components/TurnstileWidget';

export default function InquiryVerification({ onTokenChange }: { onTokenChange: (token: string) => void }) {
  const [notice, setNotice] = useState('');

  return (
    <div className="agency-inquiry-verification">
      <TurnstileWidget
        action="contact"
        size="flexible"
        onVerify={(token) => {
          setNotice('');
          onTokenChange(token);
        }}
        onExpire={() => {
          onTokenChange('');
          setNotice('Verification expired. Wait for the check to refresh.');
        }}
        onError={() => {
          onTokenChange('');
          setNotice('Verification is unavailable. If the check does not reload, refresh the page and try again.');
        }}
      />
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
