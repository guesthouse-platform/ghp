import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function Home() {
  return (
    <View className="flex-1 items-center justify-center bg-white px-6 gap-6">
      <View className="items-center">
        <Text className="text-2xl font-bold">CommuneHub</Text>
        <Text className="mt-2 text-gray-600">Phase 1 — Cameroon</Text>
      </View>

      <Link
        href="/properties/new"
        className="bg-blue-600 text-white font-semibold rounded px-6 py-3"
      >
        List a property
      </Link>
    </View>
  );
}
