import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function TopUpScreen({ navigation, route }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (route.params?.user) {
      setUser(route.params.user);
    } else {
      (async () => {
        const u = await AsyncStorage.getItem('user');
        if (u) setUser(JSON.parse(u));
        else navigation.replace('Login');
      })();
    }
  }, []);

  const handleTopUp = async (amount) => {
    if (!user) return;
    const updatedUser = { ...user, money: user.money + amount };

    await AsyncStorage.setItem('user', JSON.stringify(updatedUser));

    const usersJson = await AsyncStorage.getItem('users');
    const users = usersJson ? JSON.parse(usersJson) : {};
    users[updatedUser.username] = updatedUser;
    await AsyncStorage.setItem('users', JSON.stringify(users));

    alert(`🙏 Tăng damage thành công +${amount} niềm tin!`);
    navigation.replace('Home'); // quay lại trang chủ
  };

  const topupOptions = [10, 20, 50, 100, 200, 500, 1000, 1500, 2000];

  if (!user) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>💰 Thêm Damage</Text>
      <Text style={styles.info}>Niềm tin hiện có: {user.money}</Text>

      <View style={styles.optionsContainer}>
        {topupOptions.map((amount) => (
          <TouchableOpacity
            key={amount}
            style={styles.amountButton}
            onPress={() => handleTopUp(amount)}
          >
            <Text style={styles.amountText}>+{amount}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backText}>⬅️ Quay lại</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 10 },
  info: { fontSize: 18, marginBottom: 20 },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  amountButton: {
    backgroundColor: '#007bff',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 10,
    margin: 8,
  },
  amountText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  backButton: {
    marginTop: 40,
    backgroundColor: '#e63946',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  backText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
