import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SCREEN_WIDTH = Dimensions.get('window').width;

const DIFFICULTY_LEVELS = {
  easy: {
    range: [1, 20],
    multiplier: 13.6,
    name: 'DỄ',
    color: '#27ae60'
  },
  medium: {
    range: [1, 75],
    multiplier: 36,
    name: 'TRUNG BÌNH',
    color: '#f39c12'
  },
  hard: {
    range: [1, 150],
    multiplier: 70,
    name: 'KHÓ',
    color: '#e74c3c'
  }
};

export default function DoanSo({ navigation }) {
  const [money, setMoney] = useState(1000);
  const [selectedLevel, setSelectedLevel] = useState('easy');
  const [betAmount, setBetAmount] = useState('');
  const [predictedNumber, setPredictedNumber] = useState('');
  const [isRolling, setIsRolling] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const scrollViewRef = useRef();

  useEffect(() => {
    (async () => {
      const u = await AsyncStorage.getItem('user');
      if (!u) return;
      const parsed = JSON.parse(u);
      setMoney(parsed.money || 1000);
      
      const hasSeenRules = await AsyncStorage.getItem('hasSeenDoanSoRules');
      if (!hasSeenRules) {
        setShowRules(true);
        await AsyncStorage.setItem('hasSeenDoanSoRules', 'true');
      }
    })();
  }, []);

  const saveMoney = async (newMoney) => {
    setMoney(newMoney);
    const u = await AsyncStorage.getItem('user');
    if (!u) return;
    const user = JSON.parse(u);
    user.money = newMoney;
    await AsyncStorage.setItem('user', JSON.stringify(user));
  };

  const generateRandomNumber = () => {
    const [min, max] = DIFFICULTY_LEVELS[selectedLevel].range;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  const playGame = async () => {
    if (!betAmount || !predictedNumber) {
      Alert.alert('Cảnh báo', 'Vui lòng nhập số tiền cược và số dự đoán!');
      return;
    }

    const bet = parseInt(betAmount);
    const predicted = parseInt(predictedNumber);
    const [min, max] = DIFFICULTY_LEVELS[selectedLevel].range;

    if (bet < 1) {
      Alert.alert('Lỗi', 'Số tiền cược tối thiểu là 1!');
      return;
    }

    if (predicted < min || predicted > max) {
      Alert.alert('Lỗi', `Số dự đoán phải từ ${min} đến ${max}!`);
      return;
    }

    if (money < bet) {
      Alert.alert('Cảnh báo', 'Không đủ tiền để cược!');
      return;
    }

    if (isRolling) return;

    setIsRolling(true);
    let newMoney = money - bet;
    setMoney(newMoney);

    // Hiệu ứng loading
    setResult({ type: 'rolling', message: 'Đang quay số...' });

    setTimeout(async () => {
      const randomNumber = generateRandomNumber();
      const isWin = randomNumber === predicted;
      const multiplier = DIFFICULTY_LEVELS[selectedLevel].multiplier;
      const winAmount = isWin ? Math.floor(bet * multiplier) : 0;

      if (isWin) {
        newMoney += winAmount;
        await saveMoney(newMoney);
      }

      const historyItem = {
        level: selectedLevel,
        betAmount: bet,
        predictedNumber: predicted,
        actualNumber: randomNumber,
        winAmount: winAmount,
        isWin: isWin,
        time: new Date().toLocaleTimeString(),
        multiplier: multiplier
      };

      setHistory([historyItem, ...history]);
      setResult({
        type: isWin ? 'win' : 'lose',
        actualNumber: randomNumber,
        winAmount: winAmount,
        isWin: isWin
      });

      setIsRolling(false);

      // Cuộn xuống lịch sử
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      }, 100);

      if (isWin) {
        Alert.alert(
          '🎉 CHÚC MỪNG!', 
          `Bạn đã đoán đúng số ${randomNumber}!\nThắng ${winAmount} 💰\nTỷ lệ thắng: x${multiplier}`
        );
      } else {
        Alert.alert(
          '😢 CHÚC BẠN MAY MẮN LẦN SAU', 
          `Số kết quả: ${randomNumber}\nBạn đã đoán: ${predicted}\nMất ${bet} 💰`
        );
      }
    }, 2000);
  };

  const clearBet = () => {
    setBetAmount('');
    setPredictedNumber('');
    setResult(null);
  };

  const getLevelColor = (level) => {
    return DIFFICULTY_LEVELS[level].color;
  };

  const quickSelectBet = (amount) => {
    setBetAmount(amount.toString());
  };

  const renderDifficultyButtons = () => {
    return Object.entries(DIFFICULTY_LEVELS).map(([key, level]) => (
      <TouchableOpacity
        key={key}
        style={[
          styles.levelButton,
          { 
            backgroundColor: getLevelColor(key),
            borderColor: selectedLevel === key ? '#2c3e50' : 'transparent',
            borderWidth: selectedLevel === key ? 3 : 0
          }
        ]}
        onPress={() => setSelectedLevel(key)}
        disabled={isRolling}
      >
        <Text style={styles.levelButtonText}>{level.name}</Text>
        <Text style={styles.levelButtonSubtext}>
          {level.range[0]}-{level.range[1]} (x{level.multiplier})
        </Text>
      </TouchableOpacity>
    ));
  };

  const renderQuickBetButtons = () => {
    const quickAmounts = [10, 50, 100, 500];
    return (
      <View style={styles.quickBetContainer}>
        <Text style={styles.quickBetTitle}>Chọn nhanh:</Text>
        <View style={styles.quickBetRow}>
          {quickAmounts.map(amount => (
            <TouchableOpacity
              key={amount}
              style={[
                styles.quickBetButton,
                betAmount === amount.toString() && styles.quickBetButtonActive
              ]}
              onPress={() => quickSelectBet(amount)}
              disabled={isRolling}
            >
              <Text style={styles.quickBetText}>{amount}💰</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.replace('Home')}>
          <Text style={styles.navButton}>🏠 Trang chủ</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>Đoán Số</Text>
      </View>

      {/* Tiền */}
      <Text style={styles.money}>💰 Niềm tin: {money}</Text>

      {/* Kết quả */}
      <View style={styles.resultsContainer}>
        <Text style={styles.resultsLabel}>
          {result ? 'SỐ KẾT QUẢ' : 'CHỌN MỨC VÀ ĐOÁN SỐ'}
        </Text>
        <View style={styles.resultBox}>
          <Text style={styles.resultText}>
            {result ? 
              (result.type === 'rolling' ? '🎲' : result.actualNumber) 
              : '?'}
          </Text>
        </View>
        {result && result.type !== 'rolling' && (
          <Text style={[
            styles.resultMessage,
            result.isWin ? styles.winText : styles.loseText
          ]}>
            {result.isWin ? `THẮNG ${result.winAmount}💰` : 'THUA RỒI'}
          </Text>
        )}
      </View>

      {/* Luật chơi */}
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
          <Text style={styles.rule}>• Chọn mức độ và nhập số dự đoán</Text>
          <Text style={styles.rule}>• Mức DỄ: 1-20 (Thắng x13.6)</Text>
          <Text style={styles.rule}>• Mức TRUNG: 1-75 (Thắng x36)</Text>
          <Text style={styles.rule}>• Mức KHÓ: 1-150 (Thắng x70)</Text>
          <Text style={styles.rule}>• Đoán đúng số thì THẮNG LỚN!</Text>
          <TouchableOpacity 
            style={styles.understandButton}
            onPress={() => setShowRules(false)}
          >
            <Text style={styles.understandText}>ĐÃ HIỂU!</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Chọn mức độ */}
      <View style={styles.difficultySection}>
        <Text style={styles.sectionTitle}>CHỌN MỨC ĐỘ</Text>
        <View style={styles.levelButtonsContainer}>
          {renderDifficultyButtons()}
        </View>
      </View>

      {/* Nhập thông tin */}
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Tiền cược (💰)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={betAmount}
              onChangeText={setBetAmount}
              placeholder="Nhập tiền cược..."
              editable={!isRolling}
            />
          </View>
          
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>
              Số dự đoán ({DIFFICULTY_LEVELS[selectedLevel].range[0]}-{DIFFICULTY_LEVELS[selectedLevel].range[1]})
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={predictedNumber}
              onChangeText={setPredictedNumber}
              placeholder="Số may mắn..."
              editable={!isRolling}
            />
          </View>
        </View>

        {renderQuickBetButtons()}

        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.clearButton]}
            onPress={clearBet}
            disabled={isRolling}
          >
            <Text style={styles.actionButtonText}>Xóa</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.playButton,
              (!betAmount || !predictedNumber || isRolling) && styles.playButtonDisabled
            ]}
            onPress={playGame}
            disabled={!betAmount || !predictedNumber || isRolling}
          >
            <Text style={styles.actionButtonText}>
              {isRolling ? 'Đang quay...' : `Chơi (${betAmount || 0}💰)`}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Lịch sử */}
      <View style={styles.historySection}>
        <Text style={styles.historyTitle}>📜 LỊCH SỬ CHƠI</Text>
        <ScrollView 
          ref={scrollViewRef}
          style={styles.historyContainer}
          showsVerticalScrollIndicator={true}
        >
          {history.length === 0 ? (
            <Text style={styles.noHistory}>Chưa có lượt chơi nào</Text>
          ) : (
            history.map((h, idx) => (
              <View key={idx} style={[
                styles.historyItem,
                { borderLeftColor: getLevelColor(h.level) }
              ]}>
                <Text style={styles.historyTime}>{h.time}</Text>
                <Text style={styles.historyBet}>
                  Mức: {DIFFICULTY_LEVELS[h.level].name} | 
                  Cược: {h.betAmount}💰 | 
                  Dự đoán: {h.predictedNumber}
                </Text>
                <Text style={styles.historyResult}>
                  Kết quả: {h.actualNumber} | 
                  Tỷ lệ: x{h.multiplier}
                </Text>
                <Text style={[
                  styles.historyWin,
                  h.isWin ? styles.winText : styles.loseText
                ]}>
                  {h.isWin ? `THẮNG: +${h.winAmount}💰` : `THUA: -${h.betAmount}💰`}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#fff', 
    paddingTop: 40,
  },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: '#ccc',
    marginBottom: 10,
  },
  navButton: { 
    fontSize: 16, 
    color: '#007bff', 
    fontWeight: 'bold',
    padding: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  navTitle: { 
    fontSize: 22, 
    fontWeight: 'bold',
    color: '#2d3436'
  },
  money: { 
    fontSize: 24, 
    marginVertical: 10, 
    textAlign: 'center',
    fontWeight: 'bold',
    color: '#2c3e50'
  },

  resultsContainer: {
    alignItems: 'center',
    marginVertical: 15,
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#dfe6e9',
    marginHorizontal: 15,
  },
  resultsLabel: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 15,
    fontWeight: '500',
  },
  resultBox: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 4,
    borderColor: '#3498db',
  },
  resultText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  resultMessage: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 10,
  },

  rulesContainer: {
    backgroundColor: '#e8f4fd',
    padding: 15,
    borderRadius: 10,
    marginVertical: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
    marginHorizontal: 15,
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

  difficultySection: {
    padding: 15,
    backgroundColor: '#fff',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
    textAlign: 'center',
  },
  levelButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  levelButton: {
    flex: 1,
    marginHorizontal: 5,
    padding: 12,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 70,
  },
  levelButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  levelButtonSubtext: {
    color: '#fff',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
    opacity: 0.9,
  },

  inputSection: {
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderTopWidth: 2,
    borderTopColor: '#dfe6e9',
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  inputContainer: {
    flex: 1,
    marginHorizontal: 5,
  },
  inputLabel: {
    fontSize: 14,
    color: '#2c3e50',
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#bdc3c7',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    textAlign: 'center',
  },

  quickBetContainer: {
    marginBottom: 15,
  },
  quickBetTitle: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 8,
  },
  quickBetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickBetButton: {
    flex: 1,
    marginHorizontal: 5,
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#bdc3c7',
    alignItems: 'center',
  },
  quickBetButtonActive: {
    borderColor: '#3498db',
    backgroundColor: '#e8f4fd',
  },
  quickBetText: {
    fontSize: 14,
    color: '#2c3e50',
    fontWeight: '500',
  },

  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 5,
    padding: 15,
    borderRadius: 15,
    alignItems: 'center',
  },
  clearButton: {
    backgroundColor: '#95a5a6',
  },
  playButton: {
    backgroundColor: '#9b59b6',
  },
  playButtonDisabled: {
    backgroundColor: '#bdc3c7',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },

  historySection: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 15,
  },
  historyTitle: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    marginBottom: 10,
    color: '#2c3e50'
  },
  historyContainer: { 
    flex: 1,
  },
  historyItem: {
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderLeftWidth: 4,
    marginVertical: 3,
  },
  historyTime: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 2,
  },
  historyBet: {
    fontSize: 14,
    color: '#2c3e50',
    marginBottom: 2,
  },
  historyResult: {
    fontSize: 14,
    color: '#34495e',
    marginBottom: 2,
  },
  historyWin: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  winText: { 
    color: '#27ae60' 
  },
  loseText: { 
    color: '#e74c3c' 
  },
  noHistory: { 
    textAlign: 'center', 
    fontSize: 16, 
    color: '#95a5a6', 
    marginTop: 20,
    fontStyle: 'italic'
  },
});