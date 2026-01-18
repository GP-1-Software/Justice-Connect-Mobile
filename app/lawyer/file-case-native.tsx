import { supabase } from "@/lib/supabase";
import {
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
  useFonts,
} from "@expo-google-fonts/cairo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Picker } from "@react-native-picker/picker";
import Constants from "expo-constants";
import * as DocumentPicker from "expo-document-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useTheme } from "@/contexts/ThemeContext";

const cities = [
  "رام الله والبيرة",
  "نابلس",
  "الخليل",
  "بيت لحم",
  "جنين",
  "طولكرم",
  "قلقيلية",
  "سلفيت",
  "طوباس والأغوار الشمالية",
  "أريحا والأغوار",
  "القدس (الشرقية)",
];

const courtTypes = [
  { value: "صلح", label: "محكمة صلح" },
  { value: "بداية", label: "محكمة بداية" },
  { value: "تجارية", label: "المحكمة التجارية" },
  { value: "عمل", label: "محكمة العمل" },
  { value: "إدارية", label: "محكمة العدل العليا (إدارية)" },
  { value: "مستعجلة", label: "محكمة الأمور المستعجلة" },
  { value: "استئناف", label: "محكمة استئناف" },
  { value: "نقض", label: "المحكمة العليا (نقض)" },
];

const filingTypes = [
  { value: "statement_of_claim", label: "لائحة دعوى أصلية" },
  { value: "defence", label: "لائحة جوابية" },
  { value: "urgent_request", label: "طلب مستعجل" },
  { value: "procedural_request", label: "استدعاء / طلب أثناء المحاكمة" },
  { value: "appeal", label: "لائحة استئناف" },
  { value: "cassation", label: "لائحة نقض" },
  { value: "execution_request", label: "طلب تنفيذ حكم" },
  { value: "other", label: "أخرى" },
];

const caseTypes = [
  "مدني عام",
  "تجاري",
  "إيجارات",
  "تعويضات",
  "تنفيذ شيك/سند",
  "ملكية عقارية",
  "دعوى مستعجلة",
  "عمل",
  "أخرى",
];

const availableCourts: Record<string, Record<string, string>> = {
  صلح: {
    "رام الله والبيرة": "محكمة صلح رام الله",
    نابلس: "محكمة صلح نابلس",
    الخليل: "محكمة صلح الخليل",
    "بيت لحم": "محكمة صلح بيت لحم",
    جنين: "محكمة صلح جنين",
    طولكرم: "محكمة صلح طولكرم",
    قلقيلية: "محكمة صلح قلقيلية",
    سلفيت: "محكمة صلح سلفيت",
    "طوباس والأغوار الشمالية": "محكمة صلح طوباس",
    "أريحا والأغوار": "محكمة صلح أريحا",
  },
  بداية: {
    "رام الله والبيرة": "محكمة بداية رام الله",
    نابلس: "محكمة بداية نابلس",
    الخليل: "محكمة بداية الخليل",
    "بيت لحم": "محكمة بداية بيت لحم",
    جنين: "محكمة بداية جنين",
    طولكرم: "محكمة بداية طولكرم",
    قلقيلية: "محكمة بداية قلقيلية",
    "أريحا والأغوار": "محكمة بداية أريحا",
    "القدس (الشرقية)": "محكمة بداية القدس",
  },
};

export default function FileCaseNative() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isDark, colors } = useTheme();
  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
  });

  const [loading, setLoading] = useState(false);
  const [showAdditionalInfo, setShowAdditionalInfo] = useState(false);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [lawyer, setLawyer] = useState<any>(null);
  const [isLinkedCase, setIsLinkedCase] = useState(false);
  const [linkedCaseTitle, setLinkedCaseTitle] = useState("");

  const [formData, setFormData] = useState({
    city: "",
    courtType: "",
    filingType: "",
    caseType: "",
    claimValue: "",
    relationship: "",
    caseSubject: "",
    legalRequests: "",
    plaintiffName: "",
    plaintiffId: "",
    plaintiffNationality: "",
    plaintiffCapacity: "",
    plaintiffRepresentative: "",
    plaintiffAddress: "",
    plaintiffPhone: "",
    plaintiffEmail: "",
    emailNotifications: false,
    defendantType: "",
    defendantName: "",
    defendantIdOrReg: "",
    defendantAddress: "",
    declaration: false,
  });

  const [selectedCourt, setSelectedCourt] = useState(
    "← اختر المدينة ونوع المحكمة",
  );

  // Load lawyer data and linked case info
  useEffect(() => {
    const loadData = async () => {
      try {
        const userData = await AsyncStorage.getItem("user");
        if (userData) {
          const lawyerData = JSON.parse(userData);
          setLawyer(lawyerData);
        }

        // Check for linked case parameters
        if (params.caseId && params.clientId) {
          setIsLinkedCase(true);
          setLinkedCaseTitle((params.title as string) || "قضية مرتبطة");

          // Auto-fill case type if provided
          if (params.caseType) {
            setFormData((prev) => ({
              ...prev,
              caseType: params.caseType as string,
            }));
          }

          // Auto-fill case subject if description provided
          if (params.description) {
            setFormData((prev) => ({
              ...prev,
              caseSubject: params.description as string,
            }));
          }

          // Load client data from Supabase
          const { data: clientData, error } = await supabase
            .from("clients")
            .select("*")
            .eq("client_id", params.clientId)
            .single();

          if (clientData && !error) {
            setFormData((prev) => ({
              ...prev,
              plaintiffName: clientData.full_name || "",
              plaintiffId: clientData.id_number || "",
              plaintiffPhone: clientData.phone || "",
              plaintiffEmail: clientData.email || "",
              plaintiffAddress: clientData.address || "",
              plaintiffNationality: clientData.nationality || "فلسطيني",
            }));
          }
        }
      } catch (error) {
        console.error("Error loading data:", error);
      }
    };
    loadData();
  }, [params]);

  useEffect(() => {
    if (formData.city && formData.courtType) {
      const court = availableCourts[formData.courtType]?.[formData.city];
      if (court) {
        setSelectedCourt(court);
      } else {
        setSelectedCourt(`تحذير: لا توجد محكمة في ${formData.city}`);
      }
    }
  }, [formData.city, formData.courtType]);

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        multiple: true,
      });

      if (!result.canceled && result.assets) {
        setAttachments([...attachments, ...result.assets]);
      }
    } catch (error) {
      Alert.alert("خطأ", "فشل رفع الملف");
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const required = [
      "city",
      "courtType",
      "filingType",
      "caseType",
      "caseSubject",
      "legalRequests",
      "plaintiffName",
      "plaintiffPhone",
      "defendantType",
      "defendantName",
      "defendantAddress",
    ];

    for (const field of required) {
      if (!(formData as any)[field]) {
        Alert.alert("خطأ", "يرجى تعبئة جميع الحقول الإلزامية");
        return false;
      }
    }

    if (!formData.declaration) {
      Alert.alert("خطأ", "يجب الموافقة على الإقرار القانوني");
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    if (!lawyer) {
      Alert.alert("خطأ", "لم يتم العثور على بيانات المحامي");
      return;
    }

    setLoading(true);

    try {
      const apiUrl =
        Constants.expoConfig?.extra?.EXPO_PUBLIC_API_URL ||
        "https://justice-connect-mobile.onrender.com";

      // Prepare clean data object
      const submitData = {
        lawyerId: lawyer.lawyer_id || lawyer.user_id,
        selectedCourt,
        city: formData.city,
        courtType: formData.courtType,
        filingType: formData.filingType,
        caseType: formData.caseType,
        claimValue: formData.claimValue,
        relationship: formData.relationship,
        caseSubject: formData.caseSubject,
        legalRequests: formData.legalRequests,
        plaintiffName: formData.plaintiffName,
        plaintiffId: formData.plaintiffId,
        plaintiffNationality: formData.plaintiffNationality,
        plaintiffAddress: formData.plaintiffAddress,
        plaintiffPhone: formData.plaintiffPhone,
        plaintiffEmail: formData.plaintiffEmail,
        emailNotifications: formData.emailNotifications,
        defendantType: formData.defendantType,
        defendantName: formData.defendantName,
        defendantIdOrReg: formData.defendantIdOrReg,
        defendantAddress: formData.defendantAddress,
        declaration: formData.declaration,
        attachments: [],
        linkedCaseId: isLinkedCase ? params.caseId : null,
      };

      // Submit filing to API
      const response = await fetch(`${apiUrl}/api/court-clerk/submit-filing`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(submitData),
      });

      if (response.ok) {
        Alert.alert(
          "نجاح",
          "تم تقديم اللائحة بنجاح ✅\n\nسيتم مراجعتها من قبل موظف المحكمة",
          [{ text: "حسناً", onPress: () => router.back() }],
        );
      } else {
        const errorText = await response.text();
        console.error("Server response:", errorText);
        throw new Error("فشل التقديم");
      }
    } catch (error: any) {
      console.error("Submit error:", error);
      Alert.alert("خطأ", error?.message || "حدث خطأ أثناء تقديم اللائحة");
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) {
    return (
      <ActivityIndicator size="large" color="#1e3a8a" style={{ flex: 1 }} />
    );
  }

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]} 
      contentContainerStyle={styles.contentContainer}
    >
      {/* Header */}
      <LinearGradient colors={["#1e3a8a", "#1e40af"]} style={styles.header}>
        <Ionicons name="scale" size={40} color="white" />
        <Text style={[styles.headerTitle, { fontFamily: "Cairo_700Bold" }]}>
          تقديم دعوى إلكترونية جديدة
        </Text>
        <Text
          style={[styles.headerSubtitle, { fontFamily: "Cairo_400Regular" }]}
        >
          المحاكم النظامية في الضفة الغربية – 2025
        </Text>
      </LinearGradient>

      {/* Linked Case Banner */}
      {isLinkedCase && (
        <View style={styles.linkedBanner}>
          <Ionicons name="link" size={20} color="#3b82f6" />
          <View style={styles.linkedTextContainer}>
            <Text
              style={[styles.linkedTitle, { fontFamily: "Cairo_600SemiBold" }]}
            >
              مرتبطة بقضية: {linkedCaseTitle}
            </Text>
            <Text
              style={[
                styles.linkedSubtitle,
                { fontFamily: "Cairo_400Regular" },
              ]}
            >
              تم تعبئة بعض البيانات تلقائياً من القضية الأصلية
            </Text>
          </View>
        </View>
      )}

      <View style={styles.formContainer}>
        {/* 1. بيانات المحكمة */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="business" size={20} color="#1e3a8a" />
            <Text
              style={[styles.sectionTitle, { fontFamily: "Cairo_700Bold" }]}
            >
              1. بيانات المحكمة المختصة
            </Text>
          </View>

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            المحافظة / المدينة <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={formData.city}
              onValueChange={(value) =>
                setFormData({ ...formData, city: value })
              }
              style={[styles.picker, { fontFamily: "Cairo_400Regular" }]}
            >
              <Picker.Item label="-- اختر المدينة --" value="" />
              {cities.map((city) => (
                <Picker.Item key={city} label={city} value={city} />
              ))}
            </Picker>
          </View>

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            نوع المحكمة <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={formData.courtType}
              onValueChange={(value) =>
                setFormData({ ...formData, courtType: value })
              }
              style={[styles.picker, { fontFamily: "Cairo_400Regular" }]}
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

          <View
            style={[
              styles.courtDisplay,
              selectedCourt.includes("تحذير")
                ? styles.courtWarning
                : selectedCourt.includes("محكمة")
                  ? styles.courtSuccess
                  : styles.courtDefault,
            ]}
          >
            <Text style={[styles.courtText, { fontFamily: "Cairo_700Bold" }]}>
              {selectedCourt}
            </Text>
          </View>
        </View>

        {/* 2. نوع اللائحة */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-text" size={20} color="#1e3a8a" />
            <Text
              style={[styles.sectionTitle, { fontFamily: "Cairo_700Bold" }]}
            >
              2. نوع اللائحة وبيانات الدعوى
            </Text>
          </View>

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            نوع اللائحة القانونية <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={formData.filingType}
              onValueChange={(value) =>
                setFormData({ ...formData, filingType: value })
              }
              style={[styles.picker, { fontFamily: "Cairo_400Regular" }]}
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

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            نوع الدعوى <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={formData.caseType}
              onValueChange={(value) =>
                setFormData({ ...formData, caseType: value })
              }
              style={[styles.picker, { fontFamily: "Cairo_400Regular" }]}
            >
              <Picker.Item label="-- اختر نوع الدعوى --" value="" />
              {caseTypes.map((type) => (
                <Picker.Item key={type} label={type} value={type} />
              ))}
            </Picker>
          </View>

          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => setShowAdditionalInfo(!showAdditionalInfo)}
          >
            <Ionicons
              name={showAdditionalInfo ? "chevron-up" : "chevron-down"}
              size={20}
              color="#4b5563"
            />
            <Text
              style={[styles.toggleText, { fontFamily: "Cairo_600SemiBold" }]}
            >
              {showAdditionalInfo
                ? "إخفاء المعلومات الإضافية"
                : "إظهار المعلومات الإضافية (اختياري)"}
            </Text>
          </TouchableOpacity>

          {showAdditionalInfo && (
            <View>
              <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
                قيمة الدعوى بالشيكل (اختياري)
              </Text>
              <TextInput
                style={[styles.input, { fontFamily: "Cairo_400Regular" }]}
                placeholder="مثلاً: 75000"
                value={formData.claimValue}
                onChangeText={(value) =>
                  setFormData({ ...formData, claimValue: value })
                }
                keyboardType="numeric"
              />
              {formData.claimValue && parseFloat(formData.claimValue) > 0 && (
                <View style={styles.feeHint}>
                  <Ionicons
                    name="information-circle"
                    size={16}
                    color="#3b82f6"
                  />
                  <Text
                    style={[
                      styles.feeHintText,
                      { fontFamily: "Cairo_400Regular" },
                    ]}
                  >
                    الرسوم التقريبية:{" "}
                    {Math.round(parseFloat(formData.claimValue) * 0.03)} شيكل
                    (3% من القيمة)
                  </Text>
                </View>
              )}

              <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
                طبيعة العلاقة بين الأطراف
              </Text>
              <TextInput
                style={[styles.input, { fontFamily: "Cairo_400Regular" }]}
                placeholder="مثلاً: مالك / مستأجر"
                value={formData.relationship}
                onChangeText={(value) =>
                  setFormData({ ...formData, relationship: value })
                }
              />
            </View>
          )}

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            موضوع الدعوى باختصار <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.textArea, { fontFamily: "Cairo_400Regular" }]}
            placeholder="مثلاً: فسخ عقد بيع + تعويض مادي..."
            value={formData.caseSubject}
            onChangeText={(value) =>
              setFormData({ ...formData, caseSubject: value })
            }
            multiline
            numberOfLines={3}
          />

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            الطلبات القانونية <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.textArea, { fontFamily: "Cairo_400Regular" }]}
            placeholder="1) إلزام المدعى عليه بدفع مبلغ ... 2) الرسوم والمصاريف..."
            value={formData.legalRequests}
            onChangeText={(value) =>
              setFormData({ ...formData, legalRequests: value })
            }
            multiline
            numberOfLines={4}
          />
        </View>

        {/* 3. بيانات المدعي */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="person" size={20} color="#1e3a8a" />
            <Text
              style={[styles.sectionTitle, { fontFamily: "Cairo_700Bold" }]}
            >
              3. بيانات المدعي (الموكل)
            </Text>
          </View>

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            الاسم الرباعي <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, { fontFamily: "Cairo_400Regular" }]}
            value={formData.plaintiffName}
            onChangeText={(value) =>
              setFormData({ ...formData, plaintiffName: value })
            }
          />

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            رقم الهوية
          </Text>
          <TextInput
            style={[styles.input, { fontFamily: "Cairo_400Regular" }]}
            placeholder="123456789"
            value={formData.plaintiffId}
            onChangeText={(value) =>
              setFormData({ ...formData, plaintiffId: value })
            }
            maxLength={9}
            keyboardType="numeric"
          />

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            رقم الجوال <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, { fontFamily: "Cairo_400Regular" }]}
            placeholder="0599123456"
            value={formData.plaintiffPhone}
            onChangeText={(value) =>
              setFormData({ ...formData, plaintiffPhone: value })
            }
            keyboardType="phone-pad"
          />

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            البريد الإلكتروني
          </Text>
          <TextInput
            style={[styles.input, { fontFamily: "Cairo_400Regular" }]}
            value={formData.plaintiffEmail}
            onChangeText={(value) =>
              setFormData({ ...formData, plaintiffEmail: value })
            }
            keyboardType="email-address"
          />

          <View style={styles.checkboxContainer}>
            <Switch
              value={formData.emailNotifications}
              onValueChange={(value) =>
                setFormData({ ...formData, emailNotifications: value })
              }
            />
            <Text
              style={[styles.checkboxLabel, { fontFamily: "Cairo_400Regular" }]}
            >
              أوافق على استلام إشعارات إلكترونية
            </Text>
          </View>
        </View>

        {/* 4. بيانات المدعى عليه */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="people" size={20} color="#1e3a8a" />
            <Text
              style={[styles.sectionTitle, { fontFamily: "Cairo_700Bold" }]}
            >
              4. بيانات المدعى عليه
            </Text>
          </View>

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            نوع الشخص المدعى عليه <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={formData.defendantType}
              onValueChange={(value) =>
                setFormData({ ...formData, defendantType: value })
              }
              style={[styles.picker, { fontFamily: "Cairo_400Regular" }]}
            >
              <Picker.Item label="-- اختر نوع الشخص --" value="" />
              <Picker.Item label="فرد (شخص طبيعي)" value="individual" />
              <Picker.Item label="شركة / مؤسسة" value="company" />
            </Picker>
          </View>

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            الاسم الرباعي أو اسم الشركة <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, { fontFamily: "Cairo_400Regular" }]}
            value={formData.defendantName}
            onChangeText={(value) =>
              setFormData({ ...formData, defendantName: value })
            }
          />

          <Text style={[styles.label, { fontFamily: "Cairo_600SemiBold" }]}>
            عنوان المدعى عليه <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, { fontFamily: "Cairo_400Regular" }]}
            placeholder="مدينة - حي - شارع"
            value={formData.defendantAddress}
            onChangeText={(value) =>
              setFormData({ ...formData, defendantAddress: value })
            }
          />
        </View>

        {/* 5. المرفقات */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="cloud-upload" size={20} color="#1e3a8a" />
            <Text
              style={[styles.sectionTitle, { fontFamily: "Cairo_700Bold" }]}
            >
              5. رفع المرفقات
            </Text>
          </View>

          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handlePickDocument}
          >
            <Ionicons name="document-attach" size={40} color="#3b82f6" />
            <Text
              style={[styles.uploadText, { fontFamily: "Cairo_600SemiBold" }]}
            >
              اضغط لاختيار الملفات
            </Text>
          </TouchableOpacity>

          {attachments.map((file, index) => (
            <View key={index} style={styles.attachmentItem}>
              <Ionicons name="document" size={20} color="#3b82f6" />
              <Text
                style={[
                  styles.attachmentName,
                  { fontFamily: "Cairo_400Regular" },
                ]}
              >
                {file.name}
              </Text>
              <TouchableOpacity onPress={() => removeAttachment(index)}>
                <Ionicons name="close-circle" size={24} color="#ef4444" />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* 6. الإقرار */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="checkmark-circle" size={20} color="#1e3a8a" />
            <Text
              style={[styles.sectionTitle, { fontFamily: "Cairo_700Bold" }]}
            >
              6. الإقرار والموافقة
            </Text>
          </View>

          <View style={styles.checkboxContainer}>
            <Switch
              value={formData.declaration}
              onValueChange={(value) =>
                setFormData({ ...formData, declaration: value })
              }
            />
            <Text
              style={[
                styles.declarationText,
                { fontFamily: "Cairo_400Regular" },
              ]}
            >
              أقر بأن جميع البيانات الواردة أعلاه صحيحة، وأن المرفقات مطابقة
              للأصول
            </Text>
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Ionicons name="send" size={20} color="white" />
              <Text
                style={[styles.submitText, { fontFamily: "Cairo_700Bold" }]}
              >
                تقديم الدعوى إلكترونيًا
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  contentContainer: {
    paddingBottom: 40,
  },
  header: {
    padding: 24,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 24,
    color: "white",
    marginTop: 8,
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#bfdbfe",
    marginTop: 4,
  },
  linkedBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#dbeafe",
    padding: 16,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#3b82f6",
  },
  linkedTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  linkedTitle: {
    fontSize: 14,
    color: "#1e40af",
  },
  linkedSubtitle: {
    fontSize: 12,
    color: "#60a5fa",
    marginTop: 4,
  },
  formContainer: {
    padding: 16,
  },
  section: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: "#3b82f6",
  },
  sectionTitle: {
    fontSize: 18,
    color: "#1e3a8a",
    marginLeft: 8,
  },
  label: {
    fontSize: 14,
    color: "#374151",
    marginBottom: 8,
    marginTop: 12,
  },
  required: {
    color: "#ef4444",
  },
  input: {
    borderWidth: 2,
    borderColor: "#d1d5db",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    textAlign: "right",
    backgroundColor: "white",
  },
  textArea: {
    borderWidth: 2,
    borderColor: "#d1d5db",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    textAlign: "right",
    minHeight: 80,
    textAlignVertical: "top",
  },
  pickerContainer: {
    borderWidth: 2,
    borderColor: "#d1d5db",
    borderRadius: 8,
    overflow: "hidden",
  },
  picker: {
    height: 50,
  },
  courtDisplay: {
    padding: 16,
    borderRadius: 8,
    marginTop: 12,
    alignItems: "center",
  },
  courtDefault: {
    backgroundColor: "#f3f4f6",
  },
  courtSuccess: {
    backgroundColor: "#d1fae5",
  },
  courtWarning: {
    backgroundColor: "#fed7aa",
  },
  courtText: {
    fontSize: 14,
    textAlign: "center",
  },
  toggleButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    marginTop: 12,
  },
  toggleText: {
    fontSize: 14,
    color: "#4b5563",
    marginLeft: 8,
  },
  feeHint: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  feeHintText: {
    fontSize: 12,
    color: "#1e40af",
    marginLeft: 8,
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },
  checkboxLabel: {
    fontSize: 12,
    color: "#6b7280",
    marginLeft: 8,
    flex: 1,
  },
  declarationText: {
    fontSize: 14,
    color: "#374151",
    marginLeft: 8,
    flex: 1,
  },
  uploadButton: {
    borderWidth: 2,
    borderColor: "#3b82f6",
    borderStyle: "dashed",
    borderRadius: 8,
    padding: 24,
    alignItems: "center",
    backgroundColor: "#eff6ff",
  },
  uploadText: {
    fontSize: 14,
    color: "#1e40af",
    marginTop: 8,
  },
  attachmentItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    marginTop: 8,
  },
  attachmentName: {
    flex: 1,
    fontSize: 12,
    color: "#374151",
    marginLeft: 8,
  },
  submitButton: {
    backgroundColor: "#1e3a8a",
    padding: 16,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitText: {
    color: "white",
    fontSize: 16,
    marginLeft: 8,
  },
});
