import { useTheme } from '@/contexts/ThemeContext';
import { useCustomAlert } from '@/hooks/useCustomAlert';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface DaySchedule {
  enabled: boolean;
  start: string;
  end: string;
}

interface Schedule {
  sunday: DaySchedule;
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
}

interface WorkingHoursProps {
  lawyerId: string;
}

export const WorkingHours: React.FC<WorkingHoursProps> = ({ lawyerId }) => {
  const { isDark, colors } = useTheme();
  const { showAlert, AlertComponent } = useCustomAlert();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState<{
    day: string;
    field: 'start' | 'end';
  } | null>(null);
  const [schedule, setSchedule] = useState<Schedule>({
    sunday: { enabled: false, start: '09:00', end: '17:00' },
    monday: { enabled: true, start: '09:00', end: '17:00' },
    tuesday: { enabled: true, start: '09:00', end: '17:00' },
    wednesday: { enabled: true, start: '09:00', end: '17:00' },
    thursday: { enabled: true, start: '09:00', end: '17:00' },
    friday: { enabled: false, start: '09:00', end: '17:00' },
    saturday: { enabled: false, start: '09:00', end: '17:00' },
  });

  const daysOfWeek = [
    { key: 'sunday', label: 'الأحد' },
    { key: 'monday', label: 'الاثنين' },
    { key: 'tuesday', label: 'الثلاثاء' },
    { key: 'wednesday', label: 'الأربعاء' },
    { key: 'thursday', label: 'الخميس' },
    { key: 'friday', label: 'الجمعة' },
    { key: 'saturday', label: 'السبت' },
  ];

  useEffect(() => {
    loadSchedule();
  }, [lawyerId]);

  const loadSchedule = async () => {
    if (!lawyerId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('lawyer_availability')
        .select('*')
        .eq('lawyer_id', lawyerId)
        .maybeSingle();

      if (error) throw error;

      if (data && data.schedule) {
        setSchedule((prev) => ({
          ...prev,
          ...data.schedule,
        }));
      }
    } catch (error: any) {
      console.error('Schedule load error:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDay = (day: string) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: {
        ...prev[day as keyof Schedule],
        enabled: !prev[day as keyof Schedule].enabled,
      },
    }));
  };

  const handleTimeChange = (day: string, field: 'start' | 'end', date: Date) => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const timeString = `${hours}:${minutes}`;

    setSchedule((prev) => ({
      ...prev,
      [day]: {
        ...prev[day as keyof Schedule],
        [field]: timeString,
      },
    }));
    setShowTimePicker(null);
  };

  const handleSave = async () => {
    if (!lawyerId) return;
    setSaving(true);
    try {
      const { data: existing } = await supabase
        .from('lawyer_availability')
        .select('lawyer_id')
        .eq('lawyer_id', lawyerId)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('lawyer_availability')
          .update({ schedule })
          .eq('lawyer_id', lawyerId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('lawyer_availability')
          .insert([{ lawyer_id: lawyerId, schedule }]);
        if (error) throw error;
      }

      showAlert({
        title: 'نجاح',
        message: 'تم حفظ ساعات العمل بنجاح',
        type: 'success',
      });
    } catch (error: any) {
      console.error('Save schedule error:', error.message);
      showAlert({
        title: 'خطأ',
        message: 'حدث خطأ أثناء حفظ ساعات العمل',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const parseTime = (timeString: string): Date => {
    const [hours, minutes] = timeString.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          جاري التحميل...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Info Banner */}
      <View style={[styles.infoBanner, { backgroundColor: isDark ? '#1e3a8a' : '#dbeafe' }]}>
        <Ionicons name="time" size={20} color={isDark ? '#93c5fd' : '#2563eb'} />
        <Text style={[styles.infoBannerText, { color: isDark ? '#93c5fd' : '#1e40af' }]}>
          حدد ساعات عملك الأسبوعية. سيتمكن العملاء من حجز المواعيد خلال هذه الأوقات فقط.
        </Text>
      </View>

      {/* Days List */}
      <ScrollView style={styles.daysList} showsVerticalScrollIndicator={false}>
        {daysOfWeek.map(({ key, label }) => (
          <View
            key={key}
            style={[styles.dayCard, { backgroundColor: colors.card, borderColor: isDark ? '#374151' : '#e5e7eb' }]}
          >
            {/* Day Header */}
            <View style={styles.dayHeader}>
              <View style={styles.dayToggle}>
                <Text
                  style={[
                    styles.dayLabel,
                    {
                      color: schedule[key as keyof Schedule].enabled
                        ? colors.text
                        : colors.textSecondary,
                    },
                  ]}
                >
                  {label}
                </Text>
                <Switch
                  value={schedule[key as keyof Schedule].enabled}
                  onValueChange={() => handleToggleDay(key)}
                  trackColor={{ false: '#d1d5db', true: '#10b981' }}
                  thumbColor={schedule[key as keyof Schedule].enabled ? '#fff' : '#f3f4f6'}
                />
              </View>
            </View>

            {/* Time Inputs */}
            {schedule[key as keyof Schedule].enabled ? (
              <View style={styles.timeInputs}>
                {/* Start Time */}
                <View style={styles.timeInput}>
                  <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>من:</Text>
                  <TouchableOpacity
                    style={[styles.timeButton, { backgroundColor: colors.inputBackground }]}
                    onPress={() => setShowTimePicker({ day: key, field: 'start' })}
                  >
                    <Ionicons name="time-outline" size={18} color={colors.text} />
                    <Text style={[styles.timeText, { color: colors.text }]}>
                      {schedule[key as keyof Schedule].start}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* End Time */}
                <View style={styles.timeInput}>
                  <Text style={[styles.timeLabel, { color: colors.textSecondary }]}>إلى:</Text>
                  <TouchableOpacity
                    style={[styles.timeButton, { backgroundColor: colors.inputBackground }]}
                    onPress={() => setShowTimePicker({ day: key, field: 'end' })}
                  >
                    <Ionicons name="time-outline" size={18} color={colors.text} />
                    <Text style={[styles.timeText, { color: colors.text }]}>
                      {schedule[key as keyof Schedule].end}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <Text style={[styles.offDayText, { color: colors.textSecondary }]}>يوم إجازة</Text>
            )}
          </View>
        ))}
      </ScrollView>

      {/* Save Button */}
      <TouchableOpacity
        style={[styles.saveButton, saving && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.saveButtonText}>جاري الحفظ...</Text>
          </>
        ) : (
          <>
            <Ionicons name="save" size={20} color="#fff" />
            <Text style={styles.saveButtonText}>حفظ ساعات العمل</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Time Picker */}
      {showTimePicker && (
        <DateTimePicker
          value={parseTime(
            schedule[showTimePicker.day as keyof Schedule][showTimePicker.field]
          )}
          mode="time"
          is24Hour={false}
          display="default"
          onChange={(event, selectedDate) => {
            if (event.type === 'set' && selectedDate) {
              handleTimeChange(showTimePicker.day, showTimePicker.field, selectedDate);
            } else {
              setShowTimePicker(null);
            }
          }}
        />
      )}

      {AlertComponent}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
    marginTop: 16,
  },
  infoBanner: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
    lineHeight: 20,
  },
  daysList: {
    flex: 1,
  },
  dayCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  dayHeader: {
    marginBottom: 12,
  },
  dayToggle: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayLabel: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  timeInputs: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  timeInput: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  timeLabel: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
  },
  timeButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  timeText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  offDayText: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  saveButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
});
