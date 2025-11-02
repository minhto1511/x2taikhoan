import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const fadeAnim = useState(new Animated.Value(0))[0];

  useEffect(() => {
    (async () => {
      const u = await AsyncStorage.getItem('user');
      if (!u) {
        navigation.replace('Login');
        return;
      }
      setUser(JSON.parse(u));
      
      // Animation khi load
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start();
    })();
  }, []);

  const handleLogout = async () => {
    await AsyncStorage.removeItem('user');
    navigation.replace('Login');
  };

  const games = [
    { id: '1', name: 'Tụ Bảo Các', screen: 'Gacha', color: '#FF6B6B', icon: '🎎' },
    { id: '2', name: 'Du Ngoạn Giang Sơn', screen: 'BauTom', color: '#4ECDC4', icon: '⛰️' },
    { id: '3', name: 'Thiên Mệnh Luận', screen: 'TaiXiu', color: '#45B7D1', icon: '🎯' },
    { id: '4', name: 'Truy Tầm Thiên Vận', screen: 'DoanSo', color: '#96CEB4', icon: '🔢' },
    { id: '5', name: 'Tầm Long Chi Lộ', screen: 'DaoVang', color: '#FFEAA7', icon: '⛏️' },
  ];

  if (!user) return null;

  const GameCard = ({ item, index }) => (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [
          {
            translateY: fadeAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [50, 0],
            }),
          },
        ],
      }}
    >
      <TouchableOpacity
        style={[styles.gameCard, { backgroundColor: item.color }]}
        onPress={() => navigation.navigate(item.screen)}
      >
        <View style={styles.gameIcon}>
          <Text style={styles.gameIconText}>{item.icon}</Text>
        </View>
        <Text style={styles.gameName}>{item.name}</Text>
        <View style={styles.arrowContainer}>
          <Text style={styles.arrow}>➜</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#667eea" barStyle="light-content" />
      
      {/* 🌟 Navbar mới */}
      <View style={styles.navbar}>
        {/* Bên trái: Tiền + Nút nạp tiền */}
        <View style={styles.leftSection}>
          <View style={styles.moneyCard}>
            <Text style={styles.moneyText}>💰 {user.money.toLocaleString()}</Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('TopUp', { user })}
          >
            <Text style={styles.addText}>+</Text>
          </TouchableOpacity>
        </View>

        {/* Ở giữa: Tên user */}
        <View style={styles.centerSection}>
          <Text style={styles.username}>Xin chào, {user.username}</Text>
        </View>

        {/* Bên phải: Nút cài đặt */}
        <TouchableOpacity
          style={styles.settingButton}
          onPress={() => setShowSettings(!showSettings)}
        >
          <Text style={styles.settingText}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {/* 🎮 Danh sách game */}
      <View style={styles.content}>
        <Text style={styles.sectionTitle}>🌟 Khu Chuyền Tống</Text>
        <Text style={styles.sectionSubtitle}>Chọn cổng dịch chuyển để bắt đầu</Text>
        
        <FlatList
          data={games}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => <GameCard item={item} index={index} />}
          contentContainerStyle={styles.gamesList}
          showsVerticalScrollIndicator={false}
        />
      </View>

      {/* 🎛️ Menu cài đặt */}
      {showSettings && (
        <View style={styles.settingsOverlay}>
          <TouchableOpacity 
            style={styles.overlayBackground}
            onPress={() => setShowSettings(false)}
            activeOpacity={1}
          />
          <View style={styles.settingsMenu}>
            <Text style={styles.settingsTitle}>Cài Đặt</Text>
            
            <TouchableOpacity
              style={styles.settingsItem}
              onPress={() => {
                setShowSettings(false);
                navigation.navigate('Withdraw', { user });
              }}
            >
              <Text style={styles.settingsIcon}>💸</Text>
              <Text style={styles.settingsText}>Rút tiền</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.settingsItem}
              onPress={() => {
                setShowSettings(false);
                handleLogout();
              }}
            >
              <Text style={styles.settingsIcon}>🚪</Text>
              <Text style={styles.settingsText}>Đăng xuất</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.closeSettings}
              onPress={() => setShowSettings(false)}
            >
              <Text style={styles.closeSettingsText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f8f9fa',
  },
  // Navbar mới - nhỏ gọn hơn
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#667eea',
    paddingTop: 50, // Giảm padding top
    paddingHorizontal: 15,
    paddingBottom: 15, // Giảm padding bottom
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  moneyCard: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
  },
  moneyText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#fff',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  addText: {
    fontSize: 16,
    color: '#667eea',
    fontWeight: 'bold',
  },
  centerSection: {
    flex: 1,
    alignItems: 'center',
  },
  username: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  settingButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    flex: 0,
  },
  settingText: {
    fontSize: 16,
    color: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 25,
  },
  sectionTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2d3436',
    textAlign: 'center',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#636e72',
    textAlign: 'center',
    marginBottom: 30,
  },
  gamesList: {
    paddingBottom: 30,
  },
  gameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  gameIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  gameIconText: {
    fontSize: 20,
  },
  gameName: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#2d3436',
  },
  arrowContainer: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrow: {
    fontSize: 16,
    color: '#2d3436',
    fontWeight: 'bold',
  },
  settingsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  overlayBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  settingsMenu: {
    position: 'absolute',
    top: 90, // Điều chỉnh vị trí menu
    right: 15,
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 15,
    minWidth: 180,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  settingsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2d3436',
    marginBottom: 12,
    textAlign: 'center',
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  settingsIcon: {
    fontSize: 16,
    marginRight: 10,
    width: 20,
  },
  settingsText: {
    fontSize: 14,
    color: '#2d3436',
    fontWeight: '500',
  },
  closeSettings: {
    marginTop: 8,
    paddingVertical: 8,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#dfe6e9',
  },
  closeSettingsText: {
    fontSize: 13,
    color: '#636e72',
    fontWeight: '500',
  },
});