import React, { useState } from 'react';
import { View, TextInput, Button, Text, StyleSheet, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function RegisterScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleRegister = async () => {
    if (!username || !password) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ thông tin');
      return;
    }

    try {
      const json = await AsyncStorage.getItem('users');
      const users = json ? JSON.parse(json) : {}; // users là object { username: {username, password, money} }

      if (users[username]) {
        Alert.alert('Lỗi', 'Username đã tồn tại!');
        return;
      }

      // Tạo user mới với tiền mặc định 100
      const newUser = { username, password, money: 100 };
      users[username] = newUser;

      await AsyncStorage.setItem('users', JSON.stringify(users));
      await AsyncStorage.setItem('user', JSON.stringify(newUser)); // lưu user hiện tại

      Alert.alert('Thành công', 'Đăng ký thành công!');
      navigation.replace('Home');
    } catch (error) {
      console.log(error);
      Alert.alert('Lỗi', 'Đã xảy ra lỗi khi đăng ký');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📝 Register</Text>

      <TextInput
        placeholder="Username"
        value={username}
        onChangeText={setUsername}
        style={styles.input}
      />

      <TextInput
        placeholder="Password"
        value={password}
        secureTextEntry
        onChangeText={setPassword}
        style={styles.input}
      />

      <Button title="Đăng ký" onPress={handleRegister} />

      <Text
        style={styles.link}
        onPress={() => navigation.navigate('Login')}
      >
        🔙 Quay lại Login
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  input: { borderWidth: 1, marginBottom: 10, padding: 10, borderRadius: 5 },
  link: { textAlign: 'center', marginTop: 20, color: 'blue' },
});
