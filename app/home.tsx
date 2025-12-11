import { useTheme } from '@/contexts/ThemeContext';
import { Cairo_400Regular, Cairo_700Bold, Cairo_800ExtraBold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function HomeScreen() {
  const router = useRouter();
  const { isDark, toggleTheme, colors } = useTheme();
  const [showStartModal, setShowStartModal] = useState(false);
  const [currentFeature, setCurrentFeature] = useState(0);
  const fadeAnim = new Animated.Value(1);
  const scrollViewRef = useRef<ScrollView>(null);
  const [featuresY, setFeaturesY] = useState(0);

  const scrollToFeatures = () => {
    if (featuresY > 0) {
      scrollViewRef.current?.scrollTo({ y: featuresY - 20, animated: true });
    }
  };

  let [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
    Cairo_800ExtraBold,
  });

  const platformFeatures = [
    {
      icon: 'bulb',
      title: 'ذكاء اصطناعي متقدم',
      description: 'تحليل المستندات القانونية والحصول على استشارات فورية',
      color: '#8b5cf6',
    },
    {
      icon: 'shield-checkmark',
      title: 'أمان وخصوصية',
      description: 'تشفير كامل لبياناتك ومحادثاتك مع المحامين',
      color: '#06b6d4',
    },
    {
      icon: 'flash',
      title: 'سرعة وكفاءة',
      description: 'احصل على استشارة قانونية في دقائق معدودة',
      color: '#10b981',
    },
  ];

  const mainFeatures = [
    {
      icon: 'search',
      title: 'بحث ذكي عن المحامين',
      description: 'ابحث عن المحامي المناسب حسب التخصص، الموقع، سنوات الخبرة والتقييمات',
      color: '#2563eb',
    },
    {
      icon: 'calendar',
      title: 'حجز المواعيد',
      description: 'احجز موعد استشارة حضورية أو أونلاين بكل سهولة',
      color: '#06b6d4',
    },
    {
      icon: 'chatbubbles',
      title: 'تواصل آمن',
      description: 'محادثات مشفرة، مكالمات صوتية وفيديو، ومشاركة ملفات آمنة مع محاميك',
      color: '#10b981',
    },
    {
      icon: 'document-text',
      title: 'إدارة القضايا',
      description: 'تابع قضاياك بشكل كامل مع جدول زمني للأحداث والمستندات',
      color: '#8b5cf6',
    },
    {
      icon: 'card',
      title: 'دفع إلكتروني آمن',
      description: 'ادفع للاستشارات والخدمات بأمان مع متابعة الفواتير',
      color: '#ec4899',
    },
    {
      icon: 'shield-checkmark',
      title: 'محامون موثوقون',
      description: 'جميع المحامين معتمدون ومصادق على رخصهم المهنية',
      color: '#f97316',
    },
  ];

  const aiFeatures = [
    {
      icon: 'document-text',
      title: 'تحليل المستندات القانونية',
      description: 'ارفع أي عقد أو مستند قانوني واحصل على تحليل فوري يشمل ملخص بلغة بسيطة، البنود الخطرة، والمخاطر المحتملة',
      features: ['تحليل العقود', 'كشف البنود الخطرة', 'ملخص تلقائي'],
      color: '#8b5cf6',
    },
    {
      icon: 'chatbubble-ellipses',
      title: 'مساعد قانوني ذكي',
      description: 'اسأل أي سؤال قانوني واحصل على إجابات فورية من مساعدنا الذكي المدرب على القوانين المحلية',
      features: ['إجابات فورية', 'متاح 24/7', 'توجيه للتخصص المناسب'],
      color: '#06b6d4',
    },
    {
      icon: 'stats-chart',
      title: 'توقع نتائج القضايا',
      description: 'احصل على تقدير ذكي لنسبة نجاح قضيتك والمدة المتوقعة بناءً على بيانات آلاف القضايا المشابهة',
      features: ['نسبة النجاح المتوقعة', 'المدة الزمنية', 'تحليل مقارن'],
      color: '#10b981',
    },
    {
      icon: 'sparkles',
      title: 'توصية المحامي المثالي',
      description: 'نظام توصية ذكي يقترح أفضل محامي لقضيتك بناءً على التخصص، الخبرة، والتقييمات',
      features: ['مطابقة ذكية', 'تحليل الخبرات', 'أفضل التقييمات'],
      color: '#ec4899',
    },
  ];

  const howItWorksSteps = [
    {
      icon: 'person-add',
      title: 'إنشاء حساب',
      description: 'سجل حساباً مجانياً في دقائق معدودة',
      color: '#2563eb',
      number: '01',
    },
    {
      icon: 'search',
      title: 'ابحث عن محامي',
      description: 'ابحث عن المحامي المناسب حسب التخصص والموقع',
      color: '#06b6d4',
      number: '02',
    },
    {
      icon: 'calendar',
      title: 'احجز موعد',
      description: 'اختر الوقت المناسب واحجز استشارتك',
      color: '#10b981',
      number: '03',
    },
    {
      icon: 'chatbubbles',
      title: 'احصل على الاستشارة',
      description: 'تواصل مع محاميك وابدأ في حل مشكلتك',
      color: '#8b5cf6',
      number: '04',
    },
    {
      icon: 'checkmark-circle',
      title: 'تابع قضيتك',
      description: 'راقب تطورات قضيتك خطوة بخطوة',
      color: '#ec4899',
      number: '05',
    },
  ];

  // Auto-rotate features
  useEffect(() => {
    const interval = setInterval(() => {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
      
      setCurrentFeature((prev) => (prev + 1) % platformFeatures.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Dark Mode Toggle */}
      <TouchableOpacity 
        style={[styles.themeToggle, { backgroundColor: colors.card }]}
        onPress={toggleTheme}
      >
        <Ionicons 
          name={isDark ? 'sunny' : 'moon'} 
          size={24} 
          color={colors.text} 
        />
      </TouchableOpacity>

      <ScrollView ref={scrollViewRef} contentContainerStyle={styles.scrollContent}>
        {/* Hero Section */}
        <View style={styles.heroSection}>
          {/* Badge */}
          <View style={styles.badge}>
            <Ionicons name="sparkles" size={16} color="#2563eb" />
            <Text style={styles.badgeText}>منصة قانونية متكاملة مدعومة بالذكاء الاصطناعي</Text>
          </View>

          {/* Main Title */}
          <Text style={[styles.mainTitle, { color: colors.text }]}>
            استشارات قانونية
          </Text>
          <Text style={styles.gradientTitle}>احترافية وموثوقة</Text>

          {/* Description */}
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            منصة شاملة تربطك بمحامين متخصصين معتمدين. احصل على استشارات قانونية، 
            إدارة قضاياك، وتحليل مستنداتك بتقنية الذكاء الاصطناعي المتقدمة.
          </Text>

          {/* Key Benefits */}
          <View style={styles.benefits}>
            <View style={styles.benefitRow}>
              <Ionicons name="checkmark-circle" size={24} color="#10b981" />
              <Text style={[styles.benefitText, { color: colors.text }]}>
                محامون معتمدون ومصادق على رخصهم
              </Text>
            </View>
            <View style={styles.benefitRow}>
              <Ionicons name="checkmark-circle" size={24} color="#10b981" />
              <Text style={[styles.benefitText, { color: colors.text }]}>
                تشفير كامل لحماية خصوصيتك
              </Text>
            </View>
            <View style={styles.benefitRow}>
              <Ionicons name="checkmark-circle" size={24} color="#10b981" />
              <Text style={[styles.benefitText, { color: colors.text }]}>
                دعم فني متاح على مدار الساعة
              </Text>
            </View>
          </View>

          {/* CTA Buttons */}
          <View style={styles.ctaButtons}>
            <TouchableOpacity 
              style={styles.primaryCTA}
              onPress={() => setShowStartModal(true)}
            >
              <Text style={styles.primaryCTAText}>ابدأ الآن مجاناً</Text>
              <Ionicons name="arrow-back" size={20} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.secondaryCTA, { 
                backgroundColor: colors.card,
                borderColor: '#2563eb'
              }]}
              onPress={scrollToFeatures}
            >
              <Text style={styles.secondaryCTAText}>اكتشف المزايا</Text>
            </TouchableOpacity>
          </View>

          {/* Features Showcase Card */}
          <View style={[styles.featureCard, { backgroundColor: colors.card }]}>
            <Animated.View style={{ opacity: fadeAnim }}>
              <View style={styles.featureContent}>
                <View style={[styles.featureIcon, { backgroundColor: platformFeatures[currentFeature].color }]}>
                  <Ionicons 
                    name={platformFeatures[currentFeature].icon as any} 
                    size={32} 
                    color="#fff" 
                  />
                </View>
                <Text style={[styles.featureTitle, { color: colors.text }]}>
                  {platformFeatures[currentFeature].title}
                </Text>
                <Text style={[styles.featureDescription, { color: colors.textSecondary }]}>
                  {platformFeatures[currentFeature].description}
                </Text>
              </View>
            </Animated.View>

            {/* Feature Indicators */}
            <View style={styles.indicators}>
              {platformFeatures.map((_, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => setCurrentFeature(index)}
                  style={[
                    styles.indicator,
                    index === currentFeature && styles.indicatorActive
                  ]}
                />
              ))}
            </View>

            {/* Trust Badges */}
            <View style={[styles.trustBadges, { borderTopColor: colors.border }]}>
              <View style={styles.trustBadge}>
                <Ionicons name="shield-checkmark" size={24} color="#2563eb" />
                <Text style={[styles.trustText, { color: colors.text }]}>آمن ومشفر</Text>
              </View>
              <View style={styles.trustBadge}>
                <Ionicons name="checkmark-circle" size={24} color="#10b981" />
                <Text style={[styles.trustText, { color: colors.text }]}>محامون معتمدون</Text>
              </View>
              <View style={styles.trustBadge}>
                <Ionicons name="flash" size={24} color="#eab308" />
                <Text style={[styles.trustText, { color: colors.text }]}>استجابة فورية</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Main Features Section */}
        <View 
          onLayout={(event) => {
            const layout = event.nativeEvent.layout;
            setFeaturesY(layout.y);
          }}
          style={[styles.featuresSection, { backgroundColor: colors.background }]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>المزايا الأساسية</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            منصة شاملة توفر لك كل ما تحتاجه للحصول على استشارات قانونية احترافية
          </Text>

          <View style={styles.featuresGrid}>
            {mainFeatures.map((feature, index) => (
              <View key={index} style={[styles.featureItem, { backgroundColor: colors.card }]}>
                <View style={[styles.featureItemIcon, { backgroundColor: feature.color }]}>
                  <Ionicons name={feature.icon as any} size={24} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.featureItemTitle, { color: colors.text }]}>
                    {feature.title}
                  </Text>
                  <Text style={[styles.featureItemDescription, { color: colors.textSecondary }]}>
                    {feature.description}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* AI Features Section */}
        <View style={styles.aiSection}>
          <View style={styles.aiHeader}>
            <View style={styles.aiBadge}>
              <Ionicons name="bulb" size={18} color="#60a5fa" />
              <Text style={styles.aiBadgeText}>مدعوم بالذكاء الاصطناعي والتعلم الآلي</Text>
            </View>
            <Text style={styles.aiTitle}>تقنيات ذكية لخدمات قانونية متطورة</Text>
            <Text style={styles.aiSubtitle}>
              نستخدم أحدث تقنيات الذكاء الاصطناعي لتقديم تحليلات دقيقة وتوصيات ذكية
            </Text>
          </View>

          <View style={styles.aiGrid}>
            {aiFeatures.map((feature, index) => (
              <View key={index} style={styles.aiFeatureItem}>
                <View style={[styles.aiFeatureIcon, { backgroundColor: feature.color }]}>
                  <Ionicons name={feature.icon as any} size={32} color="#fff" />
                </View>
                <Text style={styles.aiFeatureTitle}>{feature.title}</Text>
                <Text style={styles.aiFeatureDescription}>{feature.description}</Text>
                <View style={styles.aiFeatureList}>
                  {feature.features.map((item, idx) => (
                    <View key={idx} style={styles.aiFeatureListItem}>
                      <Ionicons name="flash" size={14} color="#fbbf24" />
                      <Text style={styles.aiFeatureListText}>{item}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* How It Works Section */}
        <View style={[styles.howItWorksSection, { backgroundColor: colors.background }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>كيف تعمل المنصة؟</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            خطوات بسيطة للحصول على استشارة قانونية احترافية
          </Text>

          <View style={styles.stepsContainer}>
            {howItWorksSteps.map((step, index) => (
              <View key={index} style={[styles.stepItem, { backgroundColor: colors.card }]}>
                <View style={[styles.stepNumber, { backgroundColor: step.color }]}>
                  <Text style={styles.stepNumberText}>{step.number}</Text>
                </View>
                <View style={[styles.stepIcon, { backgroundColor: step.color }]}>
                  <Ionicons name={step.icon as any} size={28} color="#fff" />
                </View>
                <Text style={[styles.stepTitle, { color: colors.text }]}>{step.title}</Text>
                <Text style={[styles.stepDescription, { color: colors.textSecondary }]}>
                  {step.description}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.ctaContainer}>
            <Text style={[styles.ctaQuestion, { color: colors.textSecondary }]}>جاهز للبدء؟</Text>
            <TouchableOpacity
              style={styles.ctaButton}
              onPress={() => setShowStartModal(true)}
            >
              <Text style={styles.ctaButtonText}>ابدأ رحلتك القانونية الآن</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Start Modal */}
      <Modal
        visible={showStartModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowStartModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>مرحباً بك</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              اختر كيف تريد المتابعة
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalPrimaryButton}
                onPress={() => {
                  setShowStartModal(false);
                  router.push('/signup');
                }}
              >
                <Text style={styles.modalPrimaryButtonText}>إنشاء حساب جديد</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSecondaryButton, { backgroundColor: colors.card }]}
                onPress={() => {
                  setShowStartModal(false);
                  router.push('/login');
                }}
              >
                <Text style={styles.modalSecondaryButtonText}>أملك حساب بالفعل</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setShowStartModal(false)}
              style={styles.modalCancel}
            >
              <Text style={[styles.modalCancelText, { color: colors.textSecondary }]}>إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  themeToggle: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 100,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  heroSection: {
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: '#dbeafe',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 24,
    gap: 8,
  },
  badgeText: {
    color: '#1e40af',
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
  },
  mainTitle: {
    fontSize: 42,
    fontFamily: 'Cairo_800ExtraBold',
    textAlign: 'center',
    marginBottom: 8,
  },
  gradientTitle: {
    fontSize: 42,
    fontFamily: 'Cairo_800ExtraBold',
    color: '#2563eb',
    textAlign: 'center',
    marginBottom: 20,
  },
  description: {
    fontSize: 18,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 24,
  },
  benefits: {
    width: '100%',
    marginBottom: 32,
    gap: 12,
  },
  benefitRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
  },
  benefitText: {
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
    flex: 1,
  },
  ctaButtons: {
    width: '100%',
    gap: 16,
    marginBottom: 32,
  },
  primaryCTA: {
    backgroundColor: '#2563eb',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryCTAText: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  secondaryCTA: {
    borderWidth: 2,
    borderColor: '#2563eb',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryCTAText: {
    color: '#2563eb',
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  featureCard: {
    width: '100%',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  featureContent: {
    alignItems: 'center',
    minHeight: 200,
    justifyContent: 'center',
  },
  featureIcon: {
    width: 64,
    height: 64,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  featureTitle: {
    fontSize: 20,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  featureDescription: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    lineHeight: 24,
  },
  indicators: {
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#d1d5db',
  },
  indicatorActive: {
    width: 32,
    backgroundColor: '#2563eb',
  },
  trustBadges: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
  },
  trustBadge: {
    alignItems: 'center',
    gap: 4,
  },
  trustText: {
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 28,
    fontFamily: 'Cairo_800ExtraBold',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
    marginBottom: 24,
  },
  modalButtons: {
    width: '100%',
    gap: 16,
  },
  modalPrimaryButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalPrimaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  modalSecondaryButton: {
    borderWidth: 2,
    borderColor: '#2563eb',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalSecondaryButtonText: {
    color: '#2563eb',
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  modalCancel: {
    marginTop: 24,
  },
  modalCancelText: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  // Main Features Section
  featuresSection: {
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 28,
    fontFamily: 'Cairo_800ExtraBold',
    textAlign: 'center',
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 15,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  featuresGrid: {
    gap: 12,
  },
  featureItem: {
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  featureItemIcon: {
    width: 50,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 16,
    flexShrink: 0,
  },
  featureItemTitle: {
    fontSize: 17,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 6,
  },
  featureItemDescription: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    lineHeight: 20,
  },
  // AI Section
  aiSection: {
    backgroundColor: '#1e293b',
    paddingVertical: 32,
    paddingHorizontal: 20,
    marginVertical: 20,
    borderRadius: 20,
    marginHorizontal: 10,
  },
  aiHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  aiBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 12,
    gap: 6,
  },
  aiBadgeText: {
    color: '#93c5fd',
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
  },
  aiTitle: {
    fontSize: 24,
    fontFamily: 'Cairo_800ExtraBold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
    paddingHorizontal: 10,
  },
  aiSubtitle: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    color: '#93c5fd',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  aiGrid: {
    gap: 12,
  },
  aiFeatureItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  aiFeatureIcon: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  aiFeatureTitle: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    color: '#fff',
    marginBottom: 6,
  },
  aiFeatureDescription: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    color: '#93c5fd',
    lineHeight: 20,
    marginBottom: 10,
  },
  aiFeatureList: {
    gap: 6,
  },
  aiFeatureListItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  aiFeatureListText: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
    color: '#bfdbfe',
    flex: 1,
  },
  // How It Works Section
  howItWorksSection: {
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  stepsContainer: {
    gap: 16,
  },
  stepItem: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    position: 'relative',
  },
  stepNumber: {
    position: 'absolute',
    top: -12,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  stepNumberText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  stepIcon: {
    width: 56,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 12,
  },
  stepTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepDescription: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    lineHeight: 22,
  },
  ctaContainer: {
    alignItems: 'center',
    marginTop: 32,
  },
  ctaQuestion: {
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
    marginBottom: 16,
  },
  ctaButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  ctaButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
});
