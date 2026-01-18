import { useTheme } from "@/contexts/ThemeContext";
import {
    Cairo_400Regular,
    Cairo_700Bold,
    useFonts,
} from "@expo-google-fonts/cairo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Picker } from "@react-native-picker/picker";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

export default function LawyerCreateCase() {
  const router = useRouter();
  const { isDark, colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [lawyer, setLawyer] = useState<any>(null);

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
  });

  const [formData, setFormData] = useState({
    city: "",
    courtType: "",
    filingType: "",
    caseType: "",
    caseSubject: "",
    legalRequests: "",
    plaintiffName: "",
    plaintiffPhone: "",
    defendantName: "",
    defendantAddress: "",
  });

  const cities = [
    "رام الله والبيرة",
    "نابلس",
    "الخليل",
    "بيت لحم",
    "جنين",
    "طولكرم",
    "قلقيلية",
    "سلفيت",
  ];

  const courtTypes = [
    { value: "صلح", label: "محكمة صلح" },
    { value: "بداية", label: "محكمة بداية" },
    { value: "تجارية", label: "المحكمة التجارية" },
    { value: "عمل", label: "محكمة العمل" },
  ];

  const filingTypes = [
    { value: "statement_of_claim", label: "لائحة دعوى أصلية" },
    { value: "defence", label: "لائحة جوابية" },
    { value: "urgent_request", label: "طلب مستعجل" },
    { value: "appeal", label: "لائحة استئناف" },
  ];

  const caseTypes = [
    "مدني عام",
    "تجاري",
    "إيجارات",
    "تعويضات",
    "ملكية عقارية",
    "عمل",
  ];

  useEffect(() => {
    loadLawyer();
  }, []);

  const loadLawyer = async () => {
    try {
      const userJson = await AsyncStorage.getItem("user");
      if (userJson) {
        const user = JSON.parse(userJson);
        setLawyer(user);
      }
    } catch (error) {
      console.error("Error loading lawyer:", error);
    }
  };

  const handleSubmit = async () => {
    // Validation
    if (
      !formData.city ||
      !formData.courtType ||
      !formData.filingType ||
      !formData.caseType
    ) {
      Alert.alert("خطأ", "يرجى تعبئة جميع الحقول الإلزامية");
      return;
    }

    if (!formData.caseSubject || !formData.legalRequests) {
      Alert.alert("خطأ", "يرجى إدخال موضوع الدعوى والطلبات القانونية");
      return;
    }

    if (!formData.plaintiffName || !formData.plaintiffPhone) {
      Alert.alert("خطأ", "يرجى إدخال بيانات المدعي");
      return;
    }

    if (!formData.defendantName || !formData.defendantAddress) {
      Alert.alert("خطأ", "يرجى إدخال بيانات المدعى عليه");
      return;
    }

    setLoading(true);

    try {
      const API_BASE_URL = "https://justice-connect-mobile.onrender.com";

      const response = await fetch(`${API_BASE_URL}/api/filings/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lawyerId: lawyer?.lawyer_id || lawyer?.user_id || lawyer?.id,
          selectedCourt: `محكمة ${formData.courtType} ${formData.city}`,
          ...formData,
        }),
      });

      const result = await response.json();

      if (result.success) {
        Alert.alert("نجاح", "تم تقديم اللائحة بنجاح", [
          {
            text: "موافق",
            onPress: () => router.push("/lawyer/cases"),
          },
        ]);
      } else {
        Alert.alert("خطأ", result.message || "حدث خطأ أثناء تقديم اللائحة");
      }
    } catch (error) {
      console.error("Error:", error);
      Alert.alert("خطأ", "حدث خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) {
    return null;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-forward" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          تقديم دعوى إلكترونية جديدة
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
      >
        {/* بيانات المحكمة */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            1. بيانات المحكمة المختصة
          </Text>

          <Text style={[styles.label, { color: colors.text }]}>
            المحافظة / المدينة *
          </Text>
          <View
            style={[
              styles.pickerContainer,
              {
                backgroundColor: isDark ? "#374151" : "#f9fafb",
                borderColor: colors.border,
              },
            ]}
          >
            <Picker
              selectedValue={formData.city}
              onValueChange={(value) =>
                setFormData({ ...formData, city: value })
              }
              style={[styles.picker, { color: colors.text }]}
            >
              <Picker.Item label="-- اختر المدينة --" value="" />
              {cities.map((city) => (
                <Picker.Item key={city} label={city} value={city} />
              ))}
            </Picker>
          </View>

          <Text style={[styles.label, { color: colors.text }]}>
            نوع المحكمة *
          </Text>
          <View
            style={[
              styles.pickerContainer,
              {
                backgroundColor: isDark ? "#374151" : "#f9fafb",
                borderColor: colors.border,
              },
            ]}
          >
            <Picker
              selectedValue={formData.courtType}
              onValueChange={(value) =>
                setFormData({ ...formData, courtType: value })
              }
              style={[styles.picker, { color: colors.text }]}
            >
              <Picker.Item label="-- اختر نوع المحكمة --" value="" />
              {courtTypes.map((type) => (
                <Picker.Item
                  key={type.value}
                  label={type.label}
                  value={type.value}
                />
              ))}
            </Picker>
          </View>
        </View>

        {/* نوع اللائحة وبيانات الدعوى */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            2. نوع اللائحة وبيانات الدعوى
          </Text>

          <Text style={[styles.label, { color: colors.text }]}>
            نوع اللائحة القانونية *
          </Text>
          <View
            style={[
              styles.pickerContainer,
              {
                backgroundColor: isDark ? "#374151" : "#f9fafb",
                borderColor: colors.border,
              },
            ]}
          >
            <Picker
              selectedValue={formData.filingType}
              onValueChange={(value) =>
                setFormData({ ...formData, filingType: value })
              }
              style={[styles.picker, { color: colors.text }]}
            >
              <Picker.Item label="-- اختر نوع اللائحة --" value="" />
              {filingTypes.map((type) => (
                <Picker.Item
                  key={type.value}
                  label={type.label}
                  value={type.value}
                />
              ))}
            </Picker>
          </View>

          <Text style={[styles.label, { color: colors.text }]}>
            نوع الدعوى *
          </Text>
          <View
            style={[
              styles.pickerContainer,
              {
                backgroundColor: isDark ? "#374151" : "#f9fafb",
                borderColor: colors.border,
              },
            ]}
          >
            <Picker
              selectedValue={formData.caseType}
              onValueChange={(value) =>
                setFormData({ ...formData, caseType: value })
              }
              style={[styles.picker, { color: colors.text }]}
            >
              <Picker.Item label="-- اختر نوع الدعوى --" value="" />
              {caseTypes.map((type) => (
                <Picker.Item key={type} label={type} value={type} />
              ))}
            </Picker>
          </View>

          <Text style={[styles.label, { color: colors.text }]}>
            موضوع الدعوى باختصار *
          </Text>
          <TextInput
            style={[
              styles.textArea,
              {
                backgroundColor: isDark ? "#374151" : "#f9fafb",
                color: colors.text,
                borderColor: colors.border,
              },
            ]}
            placeholder="مثلاً: فسخ عقد بيع + تعويض مادي..."
            placeholderTextColor={colors.textSecondary}
            value={formData.caseSubject}
            onChangeText={(text) =>
              setFormData({ ...formData, caseSubject: text })
            }
            multiline
            numberOfLines={3}
          />

          <Text style={[styles.label, { color: colors.text }]}>
            الطلبات القانونية *
          </Text>
          <TextInput
            style={[
              styles.textArea,
              {
                backgroundColor: isDark ? "#374151" : "#f9fafb",
                color: colors.text,
                borderColor: colors.border,
              },
            ]}
            placeholder="أطلب الحكم بـ..."
            placeholderTextColor={colors.textSecondary}
            value={formData.legalRequests}
            onChangeText={(text) =>
              setFormData({ ...formData, legalRequests: text })
            }
            multiline
            numberOfLines={3}
          />
        </View>

        {/* بيانات المدعي */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            3. بيانات المدعي (الموكل)
          </Text>

          <Text style={[styles.label, { color: colors.text }]}>
            الاسم الكامل *
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? "#374151" : "#f9fafb",
                color: colors.text,
                borderColor: colors.border,
              },
            ]}
            placeholder="مثال: محمد أحمد حسن..."
            placeholderTextColor={colors.textSecondary}
            value={formData.plaintiffName}
            onChangeText={(text) =>
              setFormData({ ...formData, plaintiffName: text })
            }
          />

          <Text style={[styles.label, { color: colors.text }]}>
            رقم الهاتف *
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? "#374151" : "#f9fafb",
                color: colors.text,
                borderColor: colors.border,
              },
            ]}
            placeholder="05XXXXXXXX"
            placeholderTextColor={colors.textSecondary}
            value={formData.plaintiffPhone}
            onChangeText={(text) =>
              setFormData({ ...formData, plaintiffPhone: text })
            }
            keyboardType="phone-pad"
          />
        </View>

        {/* بيانات المدعى عليه */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            4. بيانات المدعى عليه
          </Text>

          <Text style={[styles.label, { color: colors.text }]}>
            الاسم الكامل *
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? "#374151" : "#f9fafb",
                color: colors.text,
                borderColor: colors.border,
              },
            ]}
            placeholder="اسم المدعى عليه..."
            placeholderTextColor={colors.textSecondary}
            value={formData.defendantName}
            onChangeText={(text) =>
              setFormData({ ...formData, defendantName: text })
            }
          />

          <Text style={[styles.label, { color: colors.text }]}>العنوان *</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? "#374151" : "#f9fafb",
                color: colors.text,
                borderColor: colors.border,
              },
            ]}
            placeholder="عنوان السكن أو المقر..."
            placeholderTextColor={colors.textSecondary}
            value={formData.defendantAddress}
            onChangeText={(text) =>
              setFormData({ ...formData, defendantAddress: text })
            }
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Ionicons name="send" size={20} color="#fff" />
          <Text style={styles.submitButtonText}>
            {loading ? "جاري الإرسال..." : "تقديم اللائحة إلكترونياً"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Platform.OS === "ios" ? 50 : 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Cairo_700Bold",
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  section: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Cairo_700Bold",
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontFamily: "Cairo_700Bold",
    marginBottom: 8,
    marginTop: 12,
  },
  pickerContainer: {
    borderRadius: 8,
    borderWidth: 1,
    overflow: "hidden",
  },
  picker: {
    fontFamily: "Cairo_400Regular",
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    fontFamily: "Cairo_400Regular",
    textAlign: "right",
  },
  textArea: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    fontFamily: "Cairo_400Regular",
    textAlign: "right",
    minHeight: 80,
    textAlignVertical: "top",
  },
  submitButton: {
    backgroundColor: "#10b981",
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
    marginBottom: 32,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Cairo_700Bold",
  },
});
