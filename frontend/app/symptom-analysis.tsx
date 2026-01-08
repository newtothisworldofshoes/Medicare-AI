import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function SymptomAnalysisScreen() {
  const params = useLocalSearchParams();

  let analysisData: any = {};
  let symptoms = '';

  try {
    if (params.data && typeof params.data === 'string') {
      analysisData = JSON.parse(params.data);
    }
    symptoms = (params.symptoms as string) || '';
  } catch (error) {
    console.error('Error parsing data:', error);
  }

  const getUrgencyColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'high':
        return '#f44336';
      case 'medium':
        return '#ff9800';
      case 'low':
        return '#4caf50';
      default:
        return '#666';
    }
  };

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'first_choice':
        return '#4caf50';
      case 'alternative':
        return '#2196F3';
      case 'common_option':
        return '#ff9800';
      default:
        return '#666';
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.scrollView}>
        {/* Symptoms Header */}
        <View style={styles.headerCard}>
          <Text style={styles.headerTitle}>Your Symptoms</Text>
          <Text style={styles.symptomsText}>{symptoms}</Text>
        </View>

        {/* Symptom Analysis */}
        {analysisData.symptom_analysis && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="analytics" size={24} color="#2196F3" />
              <Text style={styles.sectionTitle}>Analysis</Text>
            </View>

            {analysisData.symptom_analysis.urgency_level && (
              <View style={styles.urgencyBadge}>
                <Ionicons
                  name="alert-circle"
                  size={20}
                  color={getUrgencyColor(
                    analysisData.symptom_analysis.urgency_level
                  )}
                />
                <Text
                  style={[
                    styles.urgencyText,
                    {
                      color: getUrgencyColor(
                        analysisData.symptom_analysis.urgency_level
                      ),
                    },
                  ]}
                >
                  Urgency: {analysisData.symptom_analysis.urgency_level.toUpperCase()}
                </Text>
              </View>
            )}

            {analysisData.symptom_analysis.possible_causes && (
              <View style={styles.subsection}>
                <Text style={styles.subsectionTitle}>Possible Causes:</Text>
                {Array.isArray(analysisData.symptom_analysis.possible_causes) ? (
                  analysisData.symptom_analysis.possible_causes.map(
                    (cause: string, index: number) => (
                      <View key={index} style={styles.listItem}>
                        <Text style={styles.bullet}>•</Text>
                        <Text style={styles.listItemText}>{cause}</Text>
                      </View>
                    )
                  )
                ) : (
                  <Text style={styles.text}>
                    {analysisData.symptom_analysis.possible_causes}
                  </Text>
                )}
              </View>
            )}

            {analysisData.symptom_analysis.disclaimer && (
              <View style={styles.disclaimerBox}>
                <Ionicons name="information-circle" size={20} color="#ff9800" />
                <Text style={styles.disclaimerBoxText}>
                  {analysisData.symptom_analysis.disclaimer}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Recommended Medicines */}
        {analysisData.recommended_medicines &&
          Array.isArray(analysisData.recommended_medicines) && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="medical" size={24} color="#2196F3" />
                <Text style={styles.sectionTitle}>Recommended Medicines</Text>
              </View>

              {analysisData.recommended_medicines.map(
                (medicine: any, index: number) => (
                  <View key={index} style={styles.medicineCard}>
                    {/* Priority Badge */}
                    {medicine.priority && (
                      <View
                        style={[
                          styles.priorityBadge,
                          {
                            backgroundColor: getPriorityBadgeColor(
                              medicine.priority
                            ),
                          },
                        ]}
                      >
                        <Text style={styles.priorityText}>
                          {medicine.priority.replace('_', ' ').toUpperCase()}
                        </Text>
                      </View>
                    )}

                    {/* Medicine Name */}
                    <Text style={styles.medicineName}>
                      {medicine.medicine_name}
                    </Text>

                    {medicine.category && (
                      <Text style={styles.medicineCategory}>
                        {medicine.category}
                      </Text>
                    )}

                    {/* Why Recommended */}
                    {medicine.why_recommended && (
                      <View style={styles.infoBox}>
                        <Ionicons name="checkmark-circle" size={16} color="#4caf50" />
                        <Text style={styles.infoBoxText}>
                          {medicine.why_recommended}
                        </Text>
                      </View>
                    )}

                    {/* How to Take */}
                    {medicine.how_to_take && (
                      <View style={styles.subsection}>
                        <Text style={styles.subsectionTitle}>How to Take:</Text>
                        {medicine.how_to_take.timing && (
                          <Text style={styles.detailText}>
                            • Timing: {medicine.how_to_take.timing}
                          </Text>
                        )}
                        {medicine.how_to_take.food_relation && (
                          <Text style={styles.detailText}>
                            • Food: {medicine.how_to_take.food_relation}
                          </Text>
                        )}
                        {medicine.how_to_take.frequency && (
                          <Text style={styles.detailText}>
                            • Frequency: {medicine.how_to_take.frequency}
                          </Text>
                        )}
                      </View>
                    )}

                    {/* Dosage */}
                    {medicine.dosage && (
                      <View style={styles.subsection}>
                        <Text style={styles.subsectionTitle}>Dosage:</Text>
                        {medicine.dosage.range && (
                          <Text style={styles.detailText}>
                            • Range: {medicine.dosage.range}
                          </Text>
                        )}
                        {medicine.dosage.max_daily && (
                          <Text style={[styles.detailText, { color: '#f44336' }]}>
                            • Max Daily: {medicine.dosage.max_daily}
                          </Text>
                        )}
                      </View>
                    )}

                    {/* Safety */}
                    {medicine.safety && (
                      <View style={styles.subsection}>
                        <Text style={styles.subsectionTitle}>Safety:</Text>
                        {medicine.safety.pregnancy && (
                          <Text style={styles.detailText}>
                            • Pregnancy: {medicine.safety.pregnancy}
                          </Text>
                        )}
                        {medicine.safety.age_suitability && (
                          <Text style={styles.detailText}>
                            • Age: {medicine.safety.age_suitability}
                          </Text>
                        )}
                        {medicine.safety.warnings &&
                          Array.isArray(medicine.safety.warnings) && (
                            <View style={styles.warningsBox}>
                              {medicine.safety.warnings.map(
                                (warning: string, wIndex: number) => (
                                  <Text key={wIndex} style={styles.warningText}>
                                    ⚠️ {warning}
                                  </Text>
                                )
                              )}
                            </View>
                          )}
                      </View>
                    )}
                  </View>
                )
              )}
            </View>
          )}

        {/* Non-Drug Remedies */}
        {analysisData.non_drug_remedies &&
          Array.isArray(analysisData.non_drug_remedies) && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="leaf" size={24} color="#4caf50" />
                <Text style={styles.sectionTitle}>Natural Remedies</Text>
              </View>
              {analysisData.non_drug_remedies.map(
                (remedy: string, index: number) => (
                  <View key={index} style={styles.listItem}>
                    <Text style={styles.bullet}>•</Text>
                    <Text style={styles.listItemText}>{remedy}</Text>
                  </View>
                )
              )}
            </View>
          )}

        {/* When to See Doctor */}
        {analysisData.when_to_see_doctor &&
          Array.isArray(analysisData.when_to_see_doctor) && (
            <View style={[styles.section, { backgroundColor: '#ffebee' }]}>
              <View style={styles.sectionHeader}>
                <Ionicons name="medkit" size={24} color="#f44336" />
                <Text style={[styles.sectionTitle, { color: '#f44336' }]}>
                  When to See a Doctor
                </Text>
              </View>
              {analysisData.when_to_see_doctor.map(
                (situation: string, index: number) => (
                  <View key={index} style={styles.listItem}>
                    <Text style={styles.bullet}>•</Text>
                    <Text style={styles.listItemText}>{situation}</Text>
                  </View>
                )
              )}
            </View>
          )}

        {/* Safety Disclaimer */}
        <View style={styles.disclaimer}>
          <Ionicons name="shield-checkmark" size={24} color="#4caf50" />
          <Text style={styles.disclaimerText}>
            {analysisData.safety_disclaimer ||
              'This information is for educational purposes only and does not replace professional medical advice. Always consult a qualified doctor or pharmacist before taking any medicine.'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  headerCard: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  symptomsText: {
    fontSize: 18,
    color: '#333',
    lineHeight: 24,
  },
  section: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  urgencyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f5f5f5',
    marginBottom: 12,
    gap: 6,
  },
  urgencyText: {
    fontSize: 14,
    fontWeight: '600',
  },
  subsection: {
    marginTop: 12,
  },
  subsectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 6,
    paddingLeft: 8,
  },
  bullet: {
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  listItemText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  text: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  disclaimerBox: {
    flexDirection: 'row',
    backgroundColor: '#fff3cd',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 12,
  },
  disclaimerBoxText: {
    flex: 1,
    fontSize: 13,
    color: '#856404',
    lineHeight: 18,
  },
  medicineCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  priorityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#fff',
  },
  medicineName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  medicineCategory: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#e8f5e9',
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginBottom: 12,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 13,
    color: '#2e7d32',
    lineHeight: 18,
  },
  detailText: {
    fontSize: 13,
    color: '#333',
    lineHeight: 20,
    marginBottom: 4,
  },
  warningsBox: {
    marginTop: 8,
    padding: 10,
    backgroundColor: '#fff3cd',
    borderRadius: 8,
  },
  warningText: {
    fontSize: 12,
    color: '#856404',
    lineHeight: 18,
    marginBottom: 4,
  },
  disclaimer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#e8f5e9',
    borderRadius: 8,
    gap: 12,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    color: '#2e7d32',
    lineHeight: 18,
  },
});