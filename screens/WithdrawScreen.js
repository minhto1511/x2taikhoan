import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  StatusBar,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const banksVN = [
  'Vietcombank',
  'Agribank',
  'BIDV',
  'VietinBank',
  'Techcombank',
  'MB Bank',
  'ACB',
  'TPBank',
  'Sacombank',
  'VPBank',
  'HD Bank',
  'SHB',
  'OCB',
  'MSB',
  'VIB',
  'SCB',
  'HDBank',
  'Eximbank',
  'PVcomBank',
  'VietBank',
];

export default function WithdrawScreen({ route, navigation }) {
  const { user } = route.params;
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bank, setBank] = useState(banksVN[0]);
  const [amount, setAmount] = useState('');

  const handleWithdraw = async () => {
    // Kiểm tra các trường bắt buộc
    if (!accountName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên chủ tài khoản!');
      return;
    }

    if (!accountNumber.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập số tài khoản!');
      return;
    }

    const money = parseInt(amount) || 0;
    
    if (money <= 0) {
      Alert.alert('Lỗi', 'Vui lòng nhập số tiền hợp lệ!');
      return;
    }

    if (money > user.money) {
      Alert.alert('Lỗi', 'Số tiền rút lớn hơn số dư hiện có!');
      return;
    }

    if (money < 500) {
      Alert.alert('Lỗi', 'Số niềm tin rút tối thiểu là 500!');
      return;
    }

    // Xác nhận rút tiền
    Alert.alert(
      'Xác nhận rút tiền',
      `Bạn có chắc muốn rút ${money.toLocaleString()} về tài khoản ${bank}?\nSố TK: ${accountNumber}\nChủ TK: ${accountName}`,
      [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Xác nhận',
          onPress: async () => {
            try {
              // Trừ tiền trong tài khoản
              const updatedMoney = user.money - money;
              
              // Cập nhật thông tin user
              const updatedUser = {
                ...user,
                money: updatedMoney
              };
              
              // Lưu vào AsyncStorage
              await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
              
              // Hiển thị thông báo thành công
              Alert.alert(
                '✅ Thành công',
                `Đã rút ${money.toLocaleString()} thành công!\nSố dư còn lại: ${updatedMoney.toLocaleString()}`,
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      // Quay về màn hình trước đó
                      navigation.goBack();
                    }
                  }
                ]
              );
              
            } catch (error) {
              Alert.alert('Lỗi', 'Có lỗi xảy ra khi xử lý giao dịch!');
              console.error('Withdraw error:', error);
            }
          },
        },
      ]
    );
  };

  const quickAmounts = [500, 1000, 2000, 5000, 10000, 20000];

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#667eea" barStyle="light-content" />
      
      {/* Navbar với nút quay lại */}
      <View style={styles.navbar}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        
        <Text style={styles.navbarTitle}>🙏 Tài Phúc Hồi Quy</Text>
        
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollContent}>
        <Text style={styles.title}>🙏 Tài Phúc Hồi Quy</Text>
        
        {/* Thông tin số dư */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Số dư hiện tại</Text>
          <Text style={styles.balanceAmount}>{user.money.toLocaleString()} 💰</Text>
        </View>

        {/* Form rút tiền */}
        <View style={styles.form}>
          <Text style={styles.label}>Tên chủ tài khoản *</Text>
          <TextInput
            style={styles.input}
            value={accountName}
            onChangeText={setAccountName}
            placeholder="Nhập tên chủ tài khoản"
            placeholderTextColor="#999"
          />

          <Text style={styles.label}>Số tài khoản *</Text>
          <TextInput
            style={styles.input}
            value={accountNumber}
            onChangeText={setAccountNumber}
            placeholder="Nhập số tài khoản"
            placeholderTextColor="#999"
            keyboardType="numeric"
          />

          <Text style={styles.label}>Ngân hàng *</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={bank}
              onValueChange={(val) => setBank(val)}
              style={styles.picker}
            >
              {banksVN.map((bankName) => (
                <Picker.Item 
                  key={bankName} 
                  label={bankName} 
                  value={bankName} 
                />
              ))}
            </Picker>
          </View>

          <Text style={styles.label}>Số niềm tin rút *</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            placeholder="Nhập số tiền muốn rút"
            placeholderTextColor="#999"
            keyboardType="numeric"
          />

          {/* Chọn nhanh số tiền */}
          <Text style={styles.quickAmountLabel}>Chọn nhanh:</Text>
          <View style={styles.quickAmountContainer}>
            {quickAmounts.map((quickAmount) => (
              <TouchableOpacity
                key={quickAmount}
                style={[
                  styles.quickAmountButton,
                  amount === quickAmount.toString() && styles.quickAmountButtonActive
                ]}
                onPress={() => setAmount(quickAmount.toString())}
              >
                <Text style={[
                  styles.quickAmountText,
                  amount === quickAmount.toString() && styles.quickAmountTextActive
                ]}>
                  {quickAmount.toLocaleString()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Thông tin giao dịch */}
          <View style={styles.transactionInfo}>
            <Text style={styles.transactionText}>
              Phí giao dịch: <Text style={styles.feeText}>Miễn phí</Text>
            </Text>
            <Text style={styles.transactionText}>
              Thời gian xử lý: <Text style={styles.timeText}>1-2 giờ làm việc</Text>
            </Text>
            <Text style={styles.minAmountText}>
              Số niền tin rút tối thiểu: 500
            </Text>
          </View>

          <TouchableOpacity 
            style={[
              styles.button,
              (!accountName || !accountNumber || !amount) && styles.buttonDisabled
            ]} 
            onPress={handleWithdraw}
            disabled={!accountName || !accountNumber || !amount}
          >
            <Text style={styles.buttonText}>Hoàn trả niềm tin</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f8f9fa',
  },
  // Navbar styles
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#667eea',
    paddingTop: 50,
    paddingHorizontal: 15,
    paddingBottom: 15,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  navbarTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  placeholder: {
    width: 40, // Để cân bằng với nút back
  },
  scrollContent: {
    flex: 1,
  },
  title: { 
    fontSize: 28, 
    fontWeight: 'bold', 
    textAlign: 'center', 
    marginVertical: 20,
    color: '#2d3436',
  },
  balanceCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: 20,
  },
  balanceLabel: {
    fontSize: 16,
    color: '#636e72',
    marginBottom: 5,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2d3436',
  },
  form: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: 30,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2d3436',
    marginBottom: 8,
    marginTop: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    backgroundColor: '#f8f9fa',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    backgroundColor: '#f8f9fa',
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  quickAmountLabel: {
    fontSize: 14,
    color: '#636e72',
    marginTop: 20,
    marginBottom: 10,
  },
  quickAmountContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  quickAmountButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 8,
    minWidth: '30%',
    alignItems: 'center',
  },
  quickAmountButtonActive: {
    backgroundColor: '#007bff',
    borderColor: '#007bff',
  },
  quickAmountText: {
    fontSize: 14,
    color: '#636e72',
    fontWeight: '500',
  },
  quickAmountTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  transactionInfo: {
    backgroundColor: '#e8f4fd',
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
    marginBottom: 10,
  },
  transactionText: {
    fontSize: 14,
    color: '#2d3436',
    marginBottom: 5,
  },
  feeText: {
    color: '#27ae60',
    fontWeight: 'bold',
  },
  timeText: {
    color: '#e67e22',
    fontWeight: 'bold',
  },
  minAmountText: {
    fontSize: 12,
    color: '#636e72',
    fontStyle: 'italic',
    marginTop: 5,
  },
  button: {
    backgroundColor: '#007bff',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#007bff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonDisabled: {
    backgroundColor: '#bdc3c7',
    shadowColor: 'transparent',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});