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

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function DiceScreen({ navigation }) {
  const [money, setMoney] = useState(0);
  const [user, setUser] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [bet, setBet] = useState(10);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [history, setHistory] = useState([]);
  const [diceResult, setDiceResult] = useState(['?', '?', '?']);
  const [lastWin, setLastWin] = useState(null);
  const [showRules, setShowRules] = useState(false); // Thêm state này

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
      
      // Kiểm tra xem đã hiển thị luật chơi chưa
      const hasSeenRules = await AsyncStorage.getItem('hasSeenMinMaxRules');
      if (!hasSeenRules) {
        setShowRules(true);
        await AsyncStorage.setItem('hasSeenMinMaxRules', 'true');
      }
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

  const calculateResult = (diceValues) => {
    const sum = diceValues.reduce((a, b) => a + b, 0);
    
    if (sum >= 4 && sum <= 10) return 'Min';
    if (sum >= 11 && sum <= 17) return 'Max';

    
    return sum >= 4 && sum <= 10 ? 'Min' : 'Max';
  };

  const rollDice = async () => {
    if (isRolling) return;
    if (!selectedChoice) {
      Alert.alert('Thông báo', 'Vui lòng chọn Min hoặc Max!');
      return;
    }
    if (money < bet) {
      Alert.alert('Thông báo', 'Không đủ tiền để đặt cược!');
      return;
    }

    setIsRolling(true);
    const newMoney = money - bet;
    setMoney(newMoney);

    // Reset kết quả
    setDiceResult(['?', '?', '?']);

    // Tạo kết quả xúc xắc
    const finalResults = [
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1,
    ];

    console.log('Kết quả xúc xắc:', finalResults);

    // Hiển thị từng số sau mỗi giây
    setTimeout(() => {
      setDiceResult([finalResults[0], '?', '?']);
    }, 1000);

    setTimeout(() => {
      setDiceResult([finalResults[0], finalResults[1], '?']);
    }, 2000);

    setTimeout(() => {
      setDiceResult([finalResults[0], finalResults[1], finalResults[2]]);
      
      const result = calculateResult(finalResults);
      const sum = finalResults.reduce((a, b) => a + b, 0);
      
      let finalMoney = newMoney;
      let winAmount = 0;
      let isWin = false;

      // Tính toán kết quả - THẮNG X1.95
      if (selectedChoice === result) {
        winAmount = Math.floor(bet * 1.95); // Thắng x1.95
        finalMoney += winAmount;
        isWin = true;
        Vibration.vibrate(500);
      }

      // Tạo bản ghi lịch sử
      const time = new Date();
      const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      
      const historyEntry = {
        bet,
        choice: selectedChoice,
        result: result,
        dice: [...finalResults],
        sum: sum,
        change: isWin ? `+${winAmount - bet}` : `-${bet}`,
        time: timeStr,
        win: isWin,
      };

      // Cập nhật user
      const updatedUser = { ...user, money: finalMoney };
      saveUser(updatedUser);

      // Cập nhật state
      setLastWin(isWin ? winAmount - bet : -bet);
      setHistory((prev) => [historyEntry, ...prev]);
      setIsRolling(false);

      // Cuộn xuống để xem lịch sử mới
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      }, 100);

      // Hiển thị kết quả
      Alert.alert(
        isWin ? '🎉 CHÚC MỪNG!' : '😢 THUA RỒI',
        `Kết quả: ${result} (${sum} điểm)\n` +
        `Bạn chọn: ${selectedChoice}\n` +
        `${isWin ? `Thắng: +${winAmount - bet} 💰` : `Mất: ${bet} 💰`}`,
        [{ text: 'OK' }]
      );
    }, 3000);
  };

  const getChoiceStyle = (choice) => {
    if (selectedChoice === choice) {
      return choice === 'Max' ? styles.maxSelected : styles.minSelected;
    }
    return styles.choiceButton;
  };

  const getChoiceTextStyle = (choice) => {
    if (selectedChoice === choice) {
      return styles.choiceTextSelected;
    }
    return choice === 'Max' ? styles.maxText : styles.minText;
  };

  return (
    <View style={styles.container}>
      {/* 🧭 Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.navButton} onPress={() => navigation.replace('Home')}>
          <Text style={styles.navText}>🏠 Trang chủ</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>Min Max</Text>
        <Text style={styles.navText}>Min Max</Text> {/* Đổi thành text thay vì nút */}
      </View>

      {/* 💰 Tiền */}
      <View style={styles.moneyContainer}>
        <Text style={styles.money}>Niềm tin: {money}</Text>
        {lastWin && (
          <Text style={[styles.lastResult, lastWin > 0 ? styles.winText : styles.loseText]}>
            {lastWin > 0 ? `+${lastWin}` : lastWin} 💰
          </Text>
        )}
      </View>

      {/* 🎯 Chọn Min/Max */}
      <Text style={styles.sectionTitle}>CHỌN CỬA</Text>
      <View style={styles.choiceContainer}>
        <TouchableOpacity
          style={[styles.choiceButton, getChoiceStyle('Max')]}
          onPress={() => setSelectedChoice('Max')}
          disabled={isRolling}
        >
          <Text style={[styles.choiceText, getChoiceTextStyle('Max')]}>MAX</Text>
          <Text style={styles.choiceSubText}>(11-17 điểm)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.choiceButton, getChoiceStyle('Min')]}
          onPress={() => setSelectedChoice('Min')}
          disabled={isRolling}
        >
          <Text style={[styles.choiceText, getChoiceTextStyle('Min')]}>MIN</Text>
          <Text style={styles.choiceSubText}>(4-10 điểm)</Text>
        </TouchableOpacity>
      </View>

      {/* ⚡ Chọn mức cược */}
      <Text style={styles.sectionTitle}>MỨC CƯỢC</Text>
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

      {/* 🎲 Kết quả xúc xắc */}
      <View style={styles.diceContainer}>
        <View style={styles.diceResultContainer}>
          <Text style={styles.diceResultText}>
            {diceResult[0]} {diceResult[1]} {diceResult[2]}
          </Text>
        </View>
        <Text style={styles.diceLabel}>Kết quả xúc xắc</Text>
      </View>

      <Text style={styles.currentBet}>
        🎯 Cược hiện tại: <Text style={{ fontWeight: 'bold' }}>{bet}</Text> 💰 | 
        Chọn: <Text style={{ fontWeight: 'bold', color: selectedChoice === 'Max' ? '#e74c3c' : '#3498db' }}>
          {selectedChoice || 'Chưa chọn'}
        </Text>
      </Text>

      {/* 🎲 Button Quay */}
      <View style={styles.buttonContainer}>
        <Button
          title={isRolling ? '⏳ Đang quay...' : `🎲 LẮC XÚC XẮC (${bet}💰)`}
          onPress={rollDice}
          disabled={isRolling || !selectedChoice}
          color="#9b59b6"
        />
      </View>

      {/* 📊 Luật chơi - CHỈ HIỂN THỊ 1 LẦN */}
      {showRules && (
        <View style={styles.rulesContainer}>
          <View style={styles.rulesHeader}>
            <Text style={styles.rulesTitle}>📋 LUẬT CHƠI:</Text>
            <TouchableOpacity 
              style={styles.closeRulesButton}
              onPress={() => setShowRules(false)}
            >
              <Text style={styles.closeRulesText}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.rule}>• Max: 11-17 điểm (Thắng x1.95)</Text>
          <Text style={styles.rule}>• Min: 4-10 điểm (Thắng x1.95)</Text>
          <Text style={styles.rule}>• Tổng 3 xúc xắc = 4-17 điểm</Text>
          <TouchableOpacity 
            style={styles.understandButton}
            onPress={() => setShowRules(false)}
          >
            <Text style={styles.understandText}>ĐÃ HIỂU!</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 🗒 Lịch sử chơi - CÓ THỂ CUỘN XUỐNG */}
      <Text style={styles.historyTitle}>📜 LỊCH SỬ CƯỢC</Text>
      <ScrollView 
        ref={scrollViewRef}
        style={styles.historyContainer}
        showsVerticalScrollIndicator={true}
      >
        {history.length === 0 && (
          <Text style={styles.noHistory}>Chưa có lượt chơi nào</Text>
        )}
        {history.map((entry, idx) => (
          <View key={idx} style={styles.historyRow}>
            <Text style={styles.historyText}>{entry.bet}💰</Text>
            <Text style={[
              styles.historyText, 
              entry.choice === 'Max' ? styles.maxHistory : styles.minHistory
            ]}>
              {entry.choice}
            </Text>
            <Text style={styles.historyText}>
              {entry.dice.join(' ')}
            </Text>
            <Text style={styles.historyText}>{entry.sum}đ</Text>
            <Text style={[
              styles.historyText, 
              entry.win ? styles.winText : styles.loseText
            ]}>
              {entry.change}💰
            </Text>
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
  navButton: { 
    padding: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  navText: { 
    fontSize: 14, 
    fontWeight: 'bold', 
    color: '#6c5ce7' 
  },
  navTitle: { 
    fontSize: 22, 
    fontWeight: 'bold',
    color: '#2d3436'
  },

  moneyContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  money: { 
    fontSize: 24, 
    fontWeight: 'bold',
    color: '#2c3e50'
  },
  lastResult: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 5,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#636e72',
    textAlign: 'center',
    marginVertical: 10,
  },

  choiceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  choiceButton: {
    flex: 0.45,
    padding: 20,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: '#ddd',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  maxSelected: {
    borderColor: '#e74c3c',
    backgroundColor: '#e74c3c',
  },
  minSelected: {
    borderColor: '#3498db',
    backgroundColor: '#3498db',
  },
  choiceText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  choiceTextSelected: {
    color: '#fff',
  },
  maxText: {
    color: '#e74c3c',
  },
  minText: {
    color: '#3498db',
  },
  choiceSubText: {
    fontSize: 12,
    color: '#7f8c8d',
  },

  betContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 20,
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
    backgroundColor: '#9b59b6', 
    borderColor: '#8e44ad' 
  },
  betText: { 
    fontSize: 16, 
    color: '#2c3e50', 
    fontWeight: '500' 
  },
  betTextSelected: { 
    color: '#fff', 
    fontWeight: 'bold' 
  },

  diceContainer: {
    alignItems: 'center',
    marginVertical: 20,
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#dfe6e9',
  },
  diceResultContainer: {
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#bdc3c7',
    minWidth: 200,
    alignItems: 'center',
  },
  diceResultText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  diceLabel: {
    fontSize: 16,
    color: '#7f8c8d',
    marginTop: 10,
    fontWeight: '500',
  },

  currentBet: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 15,
    color: '#636e72',
  },

  buttonContainer: { 
    marginVertical: 15,
    paddingHorizontal: 20,
  },

  // Luật chơi styles - CẬP NHẬT
  rulesContainer: {
    backgroundColor: '#e8f4fd',
    padding: 15,
    borderRadius: 10,
    marginVertical: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
  },
  rulesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  rulesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  closeRulesButton: {
    backgroundColor: '#e74c3c',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeRulesText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  rule: {
    fontSize: 14,
    color: '#34495e',
    marginBottom: 4,
  },
  understandButton: {
    backgroundColor: '#27ae60',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  understandText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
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
  maxHistory: {
    color: '#e74c3c',
    fontWeight: 'bold',
  },
  minHistory: {
    color: '#3498db',
    fontWeight: 'bold',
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