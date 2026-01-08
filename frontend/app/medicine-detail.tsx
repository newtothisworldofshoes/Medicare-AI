import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

type InfoSection = {
  title: string;
  icon: string;
  data: any;
  render: (data: any) => JSX.Element;
};

export default function MedicineDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [bookmarked, setBookmarked] = useState(false);

  let medicineData: any = {};
  let medicineName = '';

  try {
    if (params.data && typeof params.data === 'string') {
      medicineData = JSON.parse(params.data);
    }
    medicineName = (params.medicineName as string) || '';
  } catch (error) {
    console.error('Error parsing data:', error);
  }

  const handleBookmark = async () => {
    try {
      const userId = await AsyncStorage.getItem('user_id');
      if (!userId) {
        Alert.alert('Error', 'User ID not found');
        return;
      }

      await axios.post(`${BACKEND_URL}/api/bookmark`, {
        user_id: userId,
        medicine_name: medicineName,
        medicine_info: medicineData,
      });

      setBookmarked(true);
      Alert.alert('Success', 'Medicine bookmarked successfully!');
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.response?.data?.detail || 'Failed to bookmark medicine'
      );
    }
  };

  const renderBasicInfo = (data: any) => (
    <View style={styles.infoContent}>
      {data.medicine_name && (
        <InfoRow label="Medicine Name" value={data.medicine_name} />
      )}
      {data.category && (
        <InfoRow label="Category" value={data.category} />
      )}
      {data.common_uses && (
        <InfoRow label="Common Uses" value={data.common_uses} />
      )}
    </View>
  );

  const renderHowToTake = (data: any) => (
    <View style={styles.infoContent}>
      {data.best_time && (
        <InfoRow label="Best Time" value={data.best_time} icon="time" />
      )}
      {data.food_relation && (
        <InfoRow label="Food Relation" value={data.food_relation} icon="restaurant" />
      )}
      {data.with_what && (
        <InfoRow label="Take With" value={data.with_what} icon="water" />
      )}
      {data.frequency && (
        <InfoRow label="Frequency" value={data.frequency} icon="repeat" />
      )}
    </View>
  );

  const renderDosage = (data: any) => (
    <View style={styles.infoContent}>
      {data.child_dose && (
        <InfoRow label="Child Dose" value={data.child_dose} />
      )}
      {data.adult_dose && (
        <InfoRow label="Adult Dose" value={data.adult_dose} />
      )}
      {data.elderly_dose && (
        <InfoRow label="Elderly Dose" value={data.elderly_dose} />
      )}
      {data.max_daily_dose && (
        <InfoRow label="Max Daily Dose" value={data.max_daily_dose} important />
      )}
      {data.important_note && (
        <View style={styles.warningBox}>
          <Ionicons name="warning" size={20} color="#ff9800" />
          <Text style={styles.warningText}>{data.important_note}</Text>
        </View>
      )}
    </View>
  );

  const renderEligibility = (data: any) => (
    <View style={styles.infoContent}>
      {data.eligible_groups && (
        <InfoRow label="Eligible Groups" value={data.eligible_groups} />
      )}
      {data.pregnancy && (
        <InfoRow label="Pregnancy" value={data.pregnancy} icon="woman" />
      )}
      {data.breastfeeding && (
        <InfoRow label="Breastfeeding" value={data.breastfeeding} />
      )}
      {data.conditions && (
        <InfoRow label="Medical Conditions" value={data.conditions} />
      )}
    </View>
  );

  const renderSideEffects = (data: any) => (
    <View style={styles.infoContent}>
      {data.common_side_effects && (
        <View style={styles.listSection}>
          <Text style={styles.listTitle}>Common Side Effects:</Text>
          {renderList(data.common_side_effects)}
        </View>
      )}
      {data.serious_side_effects && (
        <View style={styles.listSection}>
          <Text style={[styles.listTitle, { color: '#f44336' }]}>
            Serious Side Effects:
          </Text>
          {renderList(data.serious_side_effects)}
        </View>
      )}
      {data.when_to_stop && (
        <InfoRow label="When to Stop" value={data.when_to_stop} />
      )}
      {data.drug_interactions && (
        <InfoRow label="Drug Interactions" value={data.drug_interactions} />
      )}
    </View>
  );

  const renderList = (items: any) => {
    if (Array.isArray(items)) {
      return items.map((item, index) => (
        <View key={index} style={styles.listItem}>
          <Text style={styles.bullet}>•</Text>
          <Text style={styles.listItemText}>{item}</Text>
        </View>
      ));
    }
    return <Text style={styles.infoValue}>{String(items)}</Text>;
  };

  const sections: InfoSection[] = [
    {
      title: 'Basic Information',
      icon: 'information-circle',
      data: medicineData,
      render: renderBasicInfo,
    },
    {
      title: 'How to Take',
      icon: 'medical',
      data: medicineData.how_to_take || medicineData,
      render: renderHowToTake,
    },
    {
      title: 'Dosage Information',
      icon: 'flask',
      data: medicineData.dosage || medicineData,
      render: renderDosage,
    },
    {
      title: 'Who Can Take This',
      icon: 'people',
      data: medicineData.eligibility || medicineData,
      render: renderEligibility,
    },
    {
      title: 'Side Effects & Warnings',
      icon: 'warning',
      data: medicineData.side_effects || medicineData,
      render: renderSideEffects,
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.scrollView}>
        {/* Header Card */}
        <View style={styles.headerCard}>
          <Text style={styles.medicineName}>{medicineName}</Text>
          <TouchableOpacity
            style={styles.bookmarkBtn}
            onPress={handleBookmark}
          >
            <Ionicons
              name={bookmarked ? 'bookmark' : 'bookmark-outline'}
              size={24}
              color="#2196F3"
            />
            <Text style={styles.bookmarkText}>Bookmark</Text>
          </TouchableOpacity>
        </View>

        {/* Information Sections */}
        {sections.map((section, index) => (
          <View key={index} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name={section.icon as any} size={24} color="#2196F3" />
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>
            {section.render(section.data)}
          </View>
        ))}

        {/* Disclaimer */}
        <View style={styles.disclaimer}>
          <Ionicons name="shield-checkmark" size={24} color="#4caf50" />
          <Text style={styles.disclaimerText}>
            This information is for educational purposes only and does not
            replace professional medical advice. Always consult a qualified
            doctor or pharmacist before taking any medicine.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const InfoRow = ({
  label,
  value,
  icon,
  important,
}: {
  label: string;
  value: any;
  icon?: string;
  important?: boolean;
}) => (
  <View style={styles.infoRow}>
    <View style={styles.infoLabelContainer}>
      {icon && (
        <Ionicons
          name={icon as any}
          size={16}
          color="#666"
          style={styles.infoIcon}
        />
      )}
      <Text style={[styles.infoLabel, important && styles.importantLabel]}>
        {label}:
      </Text>
    </View>
    <Text style={[styles.infoValue, important && styles.importantValue]}>
      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
    </Text>
  </View>
);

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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  medicineName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  bookmarkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    gap: 4,
  },
  bookmarkText: {
    fontSize: 14,
    color: '#2196F3',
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
  infoContent: {
    gap: 12,
  },
  infoRow: {
    marginBottom: 8,
  },
  infoLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoIcon: {
    marginRight: 6,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  importantLabel: {
    color: '#f44336',
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  importantValue: {
    fontWeight: '600',
    color: '#f44336',
  },
  listSection: {
    marginTop: 8,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 4,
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
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#fff3cd',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: '#856404',
    lineHeight: 18,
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