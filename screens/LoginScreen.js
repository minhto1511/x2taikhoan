import React, { useState } from 'react';
import { View, TextInput, Button, Text, StyleSheet, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function LoginScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ thông tin');
      return;
    }

    try {
      const json = await AsyncStorage.getItem('users');
      const users = json ? JSON.parse(json) : {}; // users là object { username: {password, money} }

      const user = users[username];

      if (!user || user.password !== password) {
        Alert.alert('Lỗi', 'Sai username hoặc password!');
        return;
      }

      // lưu user hiện tại để GachaScreen sử dụng
      await AsyncStorage.setItem('user', JSON.stringify(user));
      navigation.replace('Home');
    } catch (error) {
      console.log(error);
      Alert.alert('Lỗi', 'Có lỗi xảy ra khi đăng nhập');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>X2 Tài Khoản</Text>
      <Text style={styles.subtitle}>Trao niềm tin, Nhận tài lộc</Text>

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

      <Button title="Đăng nhập" onPress={handleLogin} />

      <Text
        style={styles.link}
        onPress={() => navigation.navigate('Register')}
      >
        📝 Chưa có tài khoản? Đăng ký
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  input: { borderWidth: 1, marginBottom: 10, padding: 10, borderRadius: 5 },
  link: { textAlign: 'center', marginTop: 20, color: 'blue' },
title: {
  fontSize: 28,
  fontWeight: 'bold',
  textAlign: 'center',
  marginBottom: 4, // khoảng cách nhỏ để dòng dưới sát hơn
},

subtitle: {
  fontSize: 14,
  color: '#666',
  marginBottom: 20, // khoảng cách tới input
  textAlign: 'center',
},

});
