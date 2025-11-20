import { doc, getDoc, onSnapshot, setDoc, Timestamp } from 'firebase/firestore';
import { db } from './firebase';

const CONTROL_CENTER_DOC_PATH = ['adminConfig', 'controlCenter'] as const;

export interface ControlCenterSettings {
  supportEmail: string;
  supportWhatsapp: string;
  officeHours: string;
  maintenanceHeadline: string;
  maintenanceMessage: string;
  maintenanceSupportNote: string;
  updatedAt?: Date | null;
}

export const DEFAULT_CONTROL_CENTER_SETTINGS: ControlCenterSettings = {
  supportEmail: 'support@rahapremium.com',
  supportWhatsapp: '+255 700 000 000',
  officeHours: '08:00 - 22:00 EAT',
  maintenanceHeadline: 'We’ll be right back!',
  maintenanceMessage:
    'Our engineers are performing scheduled upgrades to keep RahaPremium smooth and blazing fast. Please check back in a short while.',
  maintenanceSupportNote:
    'Stay tuned! Refresh the page in a few minutes or reach out to our concierge team if you need immediate help.',
  updatedAt: null
};

const controlCenterDocRef = () => doc(db, CONTROL_CENTER_DOC_PATH[0], CONTROL_CENTER_DOC_PATH[1]);

export const getControlCenterSettings = async (): Promise<ControlCenterSettings> => {
  try {
    const snapshot = await getDoc(controlCenterDocRef());
    if (!snapshot.exists()) {
      return DEFAULT_CONTROL_CENTER_SETTINGS;
    }

    const data = snapshot.data();
    return {
      supportEmail: data.supportEmail ?? DEFAULT_CONTROL_CENTER_SETTINGS.supportEmail,
      supportWhatsapp: data.supportWhatsapp ?? DEFAULT_CONTROL_CENTER_SETTINGS.supportWhatsapp,
      officeHours: data.officeHours ?? DEFAULT_CONTROL_CENTER_SETTINGS.officeHours,
      maintenanceHeadline: data.maintenanceHeadline ?? DEFAULT_CONTROL_CENTER_SETTINGS.maintenanceHeadline,
      maintenanceMessage: data.maintenanceMessage ?? DEFAULT_CONTROL_CENTER_SETTINGS.maintenanceMessage,
      maintenanceSupportNote: data.maintenanceSupportNote ?? DEFAULT_CONTROL_CENTER_SETTINGS.maintenanceSupportNote,
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : DEFAULT_CONTROL_CENTER_SETTINGS.updatedAt
    };
  } catch (error) {
    console.error('Failed to fetch control center settings:', error);
    return DEFAULT_CONTROL_CENTER_SETTINGS;
  }
};

export const updateControlCenterSettings = async (settings: ControlCenterSettings): Promise<void> => {
  try {
    await setDoc(
      controlCenterDocRef(),
      {
        supportEmail: settings.supportEmail,
        supportWhatsapp: settings.supportWhatsapp,
        officeHours: settings.officeHours,
        maintenanceHeadline: settings.maintenanceHeadline,
        maintenanceMessage: settings.maintenanceMessage,
        maintenanceSupportNote: settings.maintenanceSupportNote,
        updatedAt: Timestamp.now()
      },
      { merge: true }
    );
  } catch (error) {
    console.error('Failed to update control center settings:', error);
    throw error;
  }
};

export const subscribeToControlCenterSettings = (
  callback: (settings: ControlCenterSettings) => void,
  onError?: (error: Error) => void
) => {
  return onSnapshot(
    controlCenterDocRef(),
    (snapshot) => {
      if (!snapshot.exists()) {
        callback(DEFAULT_CONTROL_CENTER_SETTINGS);
        return;
      }

      const data = snapshot.data();
      callback({
        supportEmail: data.supportEmail ?? DEFAULT_CONTROL_CENTER_SETTINGS.supportEmail,
        supportWhatsapp: data.supportWhatsapp ?? DEFAULT_CONTROL_CENTER_SETTINGS.supportWhatsapp,
        officeHours: data.officeHours ?? DEFAULT_CONTROL_CENTER_SETTINGS.officeHours,
        maintenanceHeadline: data.maintenanceHeadline ?? DEFAULT_CONTROL_CENTER_SETTINGS.maintenanceHeadline,
        maintenanceMessage: data.maintenanceMessage ?? DEFAULT_CONTROL_CENTER_SETTINGS.maintenanceMessage,
        maintenanceSupportNote: data.maintenanceSupportNote ?? DEFAULT_CONTROL_CENTER_SETTINGS.maintenanceSupportNote,
        updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : DEFAULT_CONTROL_CENTER_SETTINGS.updatedAt
      });
    },
    (error) => {
      console.error('Control center settings subscription error:', error);
      if (onError) {
        onError(error);
      }
    }
  );
};

const TOGGLE_DOC_PATH = ['adminConfig', 'toggleControls'] as const;

export type AdminToggleKey =
  | 'maintenanceMode'
  | 'manualPayments'
  | 'registrations'
  | 'weeklyDigest'
  | 'autoContentSync'
  | 'feedbackEnabled'
  | 'feedbackIconVisible';

export type AdminToggleSettings = Record<AdminToggleKey, boolean>;

export interface AdminToggleSettingsWithMetadata {
  values: AdminToggleSettings;
  updatedAt: Date | null;
  updatedBy: string | null;
}

export interface UpdateToggleResult {
  updatedAt: Date;
}

export const DEFAULT_ADMIN_TOGGLE_SETTINGS: AdminToggleSettings = {
  maintenanceMode: false,
  manualPayments: true,
  registrations: true,
  weeklyDigest: true,
  autoContentSync: false,
  feedbackEnabled: true,
  feedbackIconVisible: true
};

const toggleDocRef = () => doc(db, TOGGLE_DOC_PATH[0], TOGGLE_DOC_PATH[1]);

export const getAdminToggleSettings = async (): Promise<AdminToggleSettingsWithMetadata> => {
  try {
    const snapshot = await getDoc(toggleDocRef());
    if (!snapshot.exists()) {
      return {
        values: DEFAULT_ADMIN_TOGGLE_SETTINGS,
        updatedAt: null,
        updatedBy: null
      };
    }

    const data = snapshot.data();
    const values = { ...DEFAULT_ADMIN_TOGGLE_SETTINGS };

    (Object.keys(values) as AdminToggleKey[]).forEach((key) => {
      if (typeof data[key] === 'boolean') {
        values[key] = data[key] as boolean;
      }
    });

    return {
      values,
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : null
    };
  } catch (error) {
    console.error('Failed to fetch admin toggle settings:', error);
    return {
      values: DEFAULT_ADMIN_TOGGLE_SETTINGS,
      updatedAt: null,
      updatedBy: null
    };
  }
};

export const updateAdminToggleSetting = async (
  key: AdminToggleKey,
  value: boolean,
  updatedBy?: string | null
): Promise<UpdateToggleResult> => {
  try {
    const timestamp = Timestamp.now();

    await setDoc(
      toggleDocRef(),
      {
        [key]: value,
        updatedAt: timestamp,
        updatedBy: updatedBy ?? null
      },
      { merge: true }
    );

    return {
      updatedAt: timestamp.toDate()
    };
  } catch (error) {
    console.error(`Failed to update admin toggle setting "${key}":`, error);
    throw error;
  }
};

export const isManualPaymentsEnabled = async (): Promise<boolean> => {
  const settings = await getAdminToggleSettings();
  return settings.values.manualPayments;
};

export const isFeedbackEnabled = async (): Promise<boolean> => {
  const settings = await getAdminToggleSettings();
  return settings.values.feedbackEnabled;
};

export const isFeedbackIconVisible = async (): Promise<boolean> => {
  const settings = await getAdminToggleSettings();
  // If feedback is enabled, icon should always be visible
  if (settings.values.feedbackEnabled) {
    return true;
  }
  // If feedback is disabled, check if icon visibility is enabled
  return settings.values.feedbackIconVisible;
};


