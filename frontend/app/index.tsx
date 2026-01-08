import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function HomeScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'medicine' | 'symptom'>('medicine');
  const [medicineInput, setMedicineInput] = useState('');
  const [symptomInput, setSymptomInput] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [gender, setGender] = useState('');
  const [language, setLanguage] = useState('english');
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState('');

  React.useEffect(() => {
    // Generate or retrieve user ID
    const initUserId = async () => {
      let id = await AsyncStorage.getItem('user_id');
      if (!id) {
        id = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await AsyncStorage.setItem('user_id', id);
      }
      setUserId(id);
    };
    initUserId();
  }, []);

  const handleMedicineSearch = async () => {
    if (!medicineInput.trim()) {
      Alert.alert('Error', 'Please enter a medicine name');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${BACKEND_URL}/api/medicine-info`, {
        medicine_name: medicineInput.trim(),
        language: language,
        user_id: userId,
      });

      if (response.data.success) {
        router.push({
          pathname: '/medicine-detail',
          params: {
            data: JSON.stringify(response.data.data),
            medicineName: medicineInput.trim(),
          },
        });
      }
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.response?.data?.detail || 'Failed to fetch medicine information'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSymptomAnalysis = async () => {
    if (!symptomInput.trim()) {
      Alert.alert('Error', 'Please describe your symptoms');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${BACKEND_URL}/api/symptom-analysis`, {
        symptoms: symptomInput.trim(),
        age_group: ageGroup,
        gender: gender,
        language: language,
        user_id: userId,
      });

      if (response.data.success) {
        router.push({
          pathname: '/symptom-analysis',
          params: {
            data: JSON.stringify(response.data.data),
            symptoms: symptomInput.trim(),
          },
        });
      }
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.response?.data?.detail || 'Failed to analyze symptoms'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Section */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>MedGuide AI</Text>
            <Text style={styles.headerSubtitle}>
              Your trusted medicine information assistant
            </Text>
          </View>

          {/* Quick Actions */}
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => router.push('/history')}
            >
              <Ionicons name="time-outline" size={24} color="#2196F3" />
              <Text style={styles.quickActionText}>History</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() => router.push('/bookmarks')}
            >
              <Ionicons name="bookmark-outline" size={24} color="#2196F3" />
              <Text style={styles.quickActionText}>Bookmarks</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickActionBtn}
              onPress={() =>
                setLanguage(language === 'english' ? 'hindi' : 'english')
              }
            >
              <Ionicons name="language-outline" size={24} color="#2196F3" />
              <Text style={styles.quickActionText}>
                {language === 'english' ? 'English' : 'हिंदी'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tab Selection */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'medicine' && styles.activeTab,
              ]}
              onPress={() => setActiveTab('medicine')}
            >
              <Ionicons
                name="medical-outline"
                size={20}
                color={activeTab === 'medicine' ? '#fff' : '#2196F3'}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'medicine' && styles.activeTabText,
                ]}
              >
                Medicine Search
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'symptom' && styles.activeTab,
              ]}
              onPress={() => setActiveTab('symptom')}
            >
              <Ionicons
                name="pulse-outline"
                size={20}
                color={activeTab === 'symptom' ? '#fff' : '#2196F3'}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'symptom' && styles.activeTabText,
                ]}
              >
                Symptom Checker
              </Text>
            </TouchableOpacity>
          </View>

          {/* Medicine Search Form */}
          {activeTab === 'medicine' && (
            <View style={styles.form}>
              <Text style={styles.formTitle}>Search Medicine Information</Text>
              <Text style={styles.formDescription}>
                Enter the medicine name to get detailed information
              </Text>

              <View style={styles.inputContainer}>
                <Ionicons
                  name="search-outline"
                  size={20}
                  color="#999"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter medicine name (e.g., Paracetamol)"
                  placeholderTextColor="#999"
                  value={medicineInput}
                  onChangeText={setMedicineInput}
                  editable={!loading}
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  loading && styles.submitBtnDisabled,
                ]}
                onPress={handleMedicineSearch}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="search" size={20} color="#fff" />
                    <Text style={styles.submitBtnText}>Search Medicine</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Symptom Checker Form */}
          {activeTab === 'symptom' && (
            <View style={styles.form}>
              <Text style={styles.formTitle}>Symptom Checker</Text>
              <Text style={styles.formDescription}>
                Describe your symptoms to get medicine suggestions
              </Text>

              <View style={styles.inputContainer}>
                <Ionicons
                  name="create-outline"
                  size={20}
                  color="#999"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Describe your symptoms (e.g., headache, fever)"
                  placeholderTextColor="#999"
                  value={symptomInput}
                  onChangeText={setSymptomInput}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  editable={!loading}
                />
              </View>

              <View style={styles.optionalInfo}>
                <Text style={styles.optionalLabel}>Optional Information:</Text>

                <View style={styles.pickerRow}>
                  <View style={styles.pickerContainer}>
                    <Text style={styles.pickerLabel}>Age Group</Text>
                    <View style={styles.pickerButtons}>
                      {['child', 'adult', 'elderly'].map((age) => (
                        <TouchableOpacity
                          key={age}
                          style={[
                            styles.pickerBtn,
                            ageGroup === age && styles.pickerBtnActive,
                          ]}
                          onPress={() => setAgeGroup(age)}
                        >
                          <Text
                            style={[
                              styles.pickerBtnText,
                              ageGroup === age && styles.pickerBtnTextActive,
                            ]}
                          >
                            {age.charAt(0).toUpperCase() + age.slice(1)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.pickerContainer}>
                    <Text style={styles.pickerLabel}>Gender</Text>
                    <View style={styles.pickerButtons}>
                      {['male', 'female'].map((g) => (
                        <TouchableOpacity
                          key={g}
                          style={[
                            styles.pickerBtn,
                            gender === g && styles.pickerBtnActive,
                          ]}
                          onPress={() => setGender(g)}
                        >
                          <Text
                            style={[
                              styles.pickerBtnText,
                              gender === g && styles.pickerBtnTextActive,
                            ]}
                          >
                            {g.charAt(0).toUpperCase() + g.slice(1)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  loading && styles.submitBtnDisabled,
                ]}
                onPress={handleSymptomAnalysis}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="analytics" size={20} color="#fff" />
                    <Text style={styles.submitBtnText}>Analyze Symptoms</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Disclaimer */}
          <View style={styles.disclaimer}>
            <Ionicons name="information-circle-outline" size={20} color="#666" />
            <Text style={styles.disclaimerText}>
              This information is for educational purposes only and does not
              replace professional medical advice. Always consult a qualified
              doctor.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  header: {
    backgroundColor: '#2196F3',
    padding: 24,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    backgroundColor: '#fff',
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  quickActionBtn: {
    alignItems: 'center',
    padding: 8,
  },
  quickActionText: {
    marginTop: 4,
    fontSize: 12,
    color: '#333',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
    padding: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  activeTab: {
    backgroundColor: '#2196F3',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2196F3',
  },
  activeTabText: {
    color: '#fff',
  },
  form: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  formDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  optionalInfo: {
    marginBottom: 16,
  },
  optionalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 12,
  },
  pickerRow: {
    gap: 16,
  },
  pickerContainer: {
    marginBottom: 12,
  },
  pickerLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  pickerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  pickerBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  pickerBtnActive: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },
  pickerBtnText: {
    fontSize: 14,
    color: '#666',
  },
  pickerBtnTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  submitBtn: {
    backgroundColor: '#2196F3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  disclaimer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 24,
    padding: 16,
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    gap: 12,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
  },
});