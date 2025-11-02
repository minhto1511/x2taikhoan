import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Button,
  StyleSheet,
  Dimensions,
  Vibration,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const symbols = ['🍒', '🍋', '⭐', '💎', '🍉', '🍎', '🍀'];
const SCREEN_WIDTH = Dimensions.get('window').width;

export default function GachaScreen({ navigation }) {
  const [money, setMoney] = useState(0);
  const [user, setUser] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [results, setResults] = useState(['❓', '❓', '❓']);
  const [bet, setBet] = useState(10);
  const [history, setHistory] = useState([]);

  const scrollViewRef = useRef();

  useEffect(() => {
    (async () => {
      const u = await AsyncStorage.getItem('user');
      if (!u) {
        navigation.replace('Login');
        return;
      }
      const parsed = JSON.parse(u);
      setUser(parsed);
      setMoney(parsed.money);
    })();
  }, []);

  const saveUser = async (updatedUser) => {
    await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
    const usersJson = await AsyncStorage.getItem('users');
    const users = usersJson ? JSON.parse(usersJson) : {};
    users[updatedUser.username] = updatedUser;
    await AsyncStorage.setItem('users', JSON.stringify(users));
    setUser(updatedUser);
    setMoney(updatedUser.money);
  };

  const roll = async () => {
    if (isRolling) return;
    if (money < bet) {
      Alert.alert('Thông báo', 'Không đủ tiền để quay!');
      return;
    }
    
    setIsRolling(true);
    const newMoney = money - bet;
    setMoney(newMoney);
    
    // Reset kết quả hiển thị
    setResults(['🎰', '🎰', '🎰']);

    // Tạo kết quả cuối cùng
    const finalResults = [
      symbols[Math.floor(Math.random() * symbols.length)],
      symbols[Math.floor(Math.random() * symbols.length)],
      symbols[Math.floor(Math.random() * symbols.length)],
    ];

    console.log('Kết quả sẽ hiển thị:', finalResults);

    // Hiển thị từng kết quả sau mỗi giây
    setTimeout(() => {
      setResults([finalResults[0], '🎰', '🎰']);
    }, 1000);

    setTimeout(() => {
      setResults([finalResults[0], finalResults[1], '🎰']);
    }, 2000);

    setTimeout(async () => {
      // Hiển thị kết quả cuối cùng
      setResults([finalResults[0], finalResults[1], finalResults[2]]);

      let finalMoney = newMoney;
      let historyEntry = {};
      const time = new Date();
      const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      if (finalResults[0] === finalResults[1] && finalResults[1] === finalResults[2]) {
        const reward = bet * 5;
        finalMoney += reward;
        Vibration.vibrate(400);
        historyEntry = {
          bet,
          result: [...finalResults],
          change: `+${reward}`,
          time: timeStr,
          win: true,
        };
        Alert.alert('🎉 CHÚC MỪNG!', `Trúng thưởng! +${reward} 💰`);
      } else {
        historyEntry = {
          bet,
          result: [...finalResults],
          change: `-${bet}`,
          time: timeStr,
          win: false,
        };
        Alert.alert('😢 THUA RỒI', `Thua mất ${bet} 💰`);
      }

      const updatedUser = { ...user, money: finalMoney };
      await saveUser(updatedUser);

      setHistory((prev) => [historyEntry, ...prev]);
      setIsRolling(false);

      // Cuộn xuống để xem lịch sử mới
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      }, 100);
    }, 3000);
  };

  return (
    <View style={styles.container}>
      {/*  Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.navButton} onPress={() => navigation.replace('Home')}>
          <Text style={styles.navText}>🏠 Trang chủ</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}> Tụ Bảo Các</Text>
      </View>

      {/*  Tiền */}
      <Text style={styles.money}>Niềm tin: {money}</Text>

      {/*  Chọn mức cược */}
      <View style={styles.betContainer}>
        {[10, 20, 50, 100, 200, 500].map((b) => (
          <TouchableOpacity
            key={b}
            style={[styles.betButton, bet === b && styles.betSelected]}
            onPress={() => setBet(b)}
            disabled={isRolling}
          >
            <Text style={[styles.betText, bet === b && styles.betTextSelected]}>{b}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.currentBet}>
        🎯 Cược hiện tại: <Text style={{ fontWeight: 'bold' }}>{bet}</Text> 💰
      </Text>

      {/*  Kết quả hiển thị */}
      <View style={styles.resultsContainer}>
        <View style={styles.symbolsRow}>
          {results.map((symbol, index) => (
            <View key={index} style={styles.symbolBox}>
              <Text style={styles.symbolText}>{symbol}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.resultsLabel}>Kết quả quay</Text>
      </View>

      {/*  Button Quay */}
      <View style={styles.buttonContainer}>
        <Button
          title={isRolling ? '⏳ Đang quay...' : `🎲 QUAY (${bet}💰)`}
          onPress={roll}
          disabled={isRolling}
          color="#007bff"
        />
      </View>

      {/*  Luật chơi */}
      <View style={styles.rulesContainer}>
        <Text style={styles.rulesTitle}>📋 LUẬT CHƠI:</Text>
        <Text style={styles.rule}>• 3 biểu tượng giống nhau: Thắng x5</Text>
        <Text style={styles.rule}>• Khác nhau: Mất cược</Text>
      </View>

      {/* 🗒 Lịch sử chơi  */}
      <Text style={styles.historyTitle}>📜 LỊCH SỬ CHƠI</Text>
      <ScrollView 
        ref={scrollViewRef}
        style={styles.historyContainer}
        showsVerticalScrollIndicator={true}
      >
        {history.length === 0 && (
          <Text style={styles.noHistory}>Chưa có lượt quay nào</Text>
        )}
        {history.map((entry, idx) => (
          <View key={idx} style={styles.historyRow}>
            <Text style={styles.historyText}>{entry.bet}💰</Text>
            <Text style={styles.historyText}>{entry.result.join(' ')}</Text>
            <Text style={[styles.historyText, entry.win ? styles.winText : styles.loseText]}>
              {entry.change}💰
            </Text>
            <Text style={styles.historyText}>{entry.time}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#fff', 
    paddingTop: 40, 
    paddingHorizontal: 10 
  },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: '#ccc',
    marginBottom: 10,
  },
  navButton: { padding: 5 },
  navText: { fontSize: 16, fontWeight: 'bold', color: '#007bff' },
  navTitle: { fontSize: 22, fontWeight: 'bold' },

  money: { 
    fontSize: 20, 
    marginVertical: 10, 
    textAlign: 'center', 
    fontWeight: 'bold',
    color: '#2c3e50'
  },

  resultsContainer: {
    alignItems: 'center',
    marginVertical: 20,
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#dfe6e9',
  },
  symbolsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '100%',
  },
  symbolBox: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 15,
    borderWidth: 3,
    borderColor: '#bdc3c7',
    marginHorizontal: 5,
  },
  symbolText: {
    fontSize: 40,
  },
  resultsLabel: {
    fontSize: 16,
    color: '#7f8c8d',
    marginTop: 10,
    fontWeight: '500',
  },

  betContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 10,
  },
  betButton: {
    borderWidth: 2,
    borderColor: '#bdc3c7',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    margin: 4,
    backgroundColor: '#ecf0f1',
  },
  betSelected: { 
    backgroundColor: '#007bff', 
    borderColor: '#0056b3' 
  },
  betText: { fontSize: 16, color: '#2c3e50', fontWeight: '500' },
  betTextSelected: { color: '#fff', fontWeight: 'bold' },

  currentBet: { 
    fontSize: 16, 
    marginBottom: 15, 
    textAlign: 'center',
    color: '#7f8c8d'
  },

  buttonContainer: { 
    marginVertical: 15,
    paddingHorizontal: 20,
  },

  rulesContainer: {
    backgroundColor: '#e8f4fd',
    padding: 15,
    borderRadius: 10,
    marginVertical: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
  },
  rulesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  rule: {
    fontSize: 14,
    color: '#34495e',
    marginBottom: 4,
  },

  historyTitle: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    marginVertical: 10, 
    textAlign: 'center',
    color: '#2c3e50'
  },
  historyContainer: { 
    flex: 1, 
    marginBottom: 20,
    maxHeight: 200,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 3,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  historyText: { 
    fontSize: 12, 
    textAlign: 'center',
    color: '#495057',
    flex: 1,
  },
  winText: { 
    color: '#27ae60', 
    fontWeight: 'bold' 
  },
  loseText: { 
    color: '#e74c3c', 
    fontWeight: 'bold' 
  },
  noHistory: { 
    textAlign: 'center', 
    fontSize: 16, 
    color: '#95a5a6', 
    marginTop: 20,
    fontStyle: 'italic'
  },
});