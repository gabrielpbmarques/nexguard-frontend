import { CitizenHome } from '@/components/home/CitizenHome';
import { SecurityForceHome } from '@/components/home/SecurityForceHome';
import { NotificationsModal } from '@/components/ui/NotificationsModal';
import { citizenFeatures } from '@/constants/CitizenFeatures';
import { securityForceFeatures } from '@/constants/SecurityForceFeatures';
import { AccessMode } from '@/types/accessMode';
import { Feature } from '@/types/feature';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

export default function HomeScreen() {
  const { user } = useAuth();
  const [mode, setMode] = useState<AccessMode>('citizen');
  const [features, setFeatures] = useState<Feature[]>([]);
  const [isNotificationsModalVisible, setIsNotificationsModalVisible] = useState(false);

  useEffect(() => {
    if (user?.role === 'security_force') {
      setMode('security-force');
    } else {
      setMode('citizen');
    }
  }, [user?.role]);

  useEffect(() => {
    switch (mode) {
      case 'citizen':
        setFeatures(citizenFeatures);
        break;
      case 'security-force':
        setFeatures(securityForceFeatures);
        break;
      default:
        setFeatures([]);
        break;
    }
  }, [mode]);

  return (
    <>
        {mode === 'citizen' ? (
          <CitizenHome features={features} />
        ) : (
          <SecurityForceHome />
        )}

        <NotificationsModal
          visible={isNotificationsModalVisible}
          onClose={() => {
            setIsNotificationsModalVisible(false);
          }}
        />
    </>
  );
}
