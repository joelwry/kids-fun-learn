import { useState } from "react"
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  Alert,
  ActivityIndicator, Linking
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import Icon from "react-native-vector-icons/Feather"
import { useTheme } from "../../context/ThemeContext"
import EmailVerificationModal from "../../components/EmailVerificationModal"
import { API_URL,PRIVACY_URL } from '@env'

const SignupScreen = ({ navigation }) => {
  const { isDarkMode } = useTheme()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [showVerificationModal, setShowVerificationModal] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSignup = async () => {
    if (!email || !password || !confirmPassword) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }
    
    setIsLoading(true);
    console.log('About to SIGNUP user to ...'+API_URL);
    
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
  
      const data = await res.json();
  
      if (!res.ok) {
        throw new Error(data.message || "Signup failed");
      }
  
      Alert.alert("Verification Email Sent", "Please check your email to verify your account", [
        {
          text: "OK",
          onPress: () => navigation.navigate("VerifyEmail", { email }),
        },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyEmail = (emailAddress) => {
    setShowVerificationModal(false)
    navigation.navigate("VerifyEmail", { email: emailAddress })
  }

  const handlePrivacyPolicyPress = () => {
    Linking.openURL(PRIVACY_URL);
  };


  return (
    <SafeAreaView style={[styles.container, isDarkMode && styles.darkContainer]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.keyboardAvoid}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Image source={require("../../../assets/logo.png")} style={styles.logo} resizeMode="contain" />
            <Text style={[styles.title, isDarkMode && styles.darkText]}>Create Account</Text>
            <Text style={[styles.subtitle, isDarkMode && styles.darkSubText]}>
              Join Oblor Escrow to safely transact with partners
            </Text>
          </View>

          <View style={styles.formContainer}>
            <View style={[styles.inputContainer, isDarkMode && styles.darkInputContainer]}>
              <Icon name="mail" size={20} color={isDarkMode ? "#aaa" : "#666"} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, isDarkMode && styles.darkInput]}
                placeholder="Email Address"
                placeholderTextColor={isDarkMode ? "#aaa" : "#666"}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isLoading}
              />
            </View>

            <View style={[styles.inputContainer, isDarkMode && styles.darkInputContainer]}>
              <Icon name="lock" size={20} color={isDarkMode ? "#aaa" : "#666"} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, isDarkMode && styles.darkInput]}
                placeholder="Password"
                placeholderTextColor={isDarkMode ? "#aaa" : "#666"}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!isLoading}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon} disabled={isLoading}>
                <Icon name={showPassword ? "eye" : "eye-off"} size={20} color={isDarkMode ? "#aaa" : "#666"} />
              </TouchableOpacity>
            </View>

            <View style={[styles.inputContainer, isDarkMode && styles.darkInputContainer]}>
              <Icon name="lock" size={20} color={isDarkMode ? "#aaa" : "#666"} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, isDarkMode && styles.darkInput]}
                placeholder="Confirm Password"
                placeholderTextColor={isDarkMode ? "#aaa" : "#666"}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                editable={!isLoading}
              />
              <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon} disabled={isLoading}>
                <Icon name={showConfirmPassword ? "eye" : "eye-off"} size={20} color={isDarkMode ? "#aaa" : "#666"} />
              </TouchableOpacity>
            </View>

            <View style={styles.termsContainer}>
              <Text style={[styles.termsText, isDarkMode && styles.darkSubText]}>
                By signing up, you agree to our {" "}
                <Text style={styles.termsLink} onPress={handlePrivacyPolicyPress}>Privacy Policy & Terms</Text>
              </Text>
            </View>

            <TouchableOpacity 
              style={[styles.signupButton, isLoading && styles.signupButtonDisabled]} 
              onPress={handleSignup}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.signupButtonText}>Create Account</Text>
              )}
            </TouchableOpacity>

            <View style={styles.loginPrompt}>
              <Text style={[styles.loginPromptText, isDarkMode && styles.darkSubText]}>Already have an account?</Text>
              <TouchableOpacity onPress={() => navigation.navigate("Login")} disabled={isLoading}>
                <Text style={styles.loginLink}>Login</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={styles.verifyEmailLink} 
              onPress={() => setShowVerificationModal(true)}
              disabled={isLoading}
            >
              <Icon name="mail" size={16} color="#5271FF" style={styles.verifyEmailIcon} />
              <Text style={styles.verifyEmailText}>Verify your email address</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <EmailVerificationModal
        visible={showVerificationModal}
        onClose={() => setShowVerificationModal(false)}
        onSubmit={handleVerifyEmail}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  darkContainer: {
    backgroundColor: "#121212",
  },
  keyboardAvoid: {
    flex: 1,
  },
  header: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
    paddingHorizontal: 24,
  },
  backButton: {
    position: "absolute",
    left: 24,
    top: 0,
    zIndex: 10,
  },
  logo: {
    width: 60,
    height: 60,
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
  formContainer: {
    paddingHorizontal: 24,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 12,
    height: 56,
    backgroundColor: "#f9f9f9",
  },
  darkInputContainer: {
    borderColor: "#333",
    backgroundColor: "#1e1e1e",
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 16,
    color: "#333",
  },
  darkInput: {
    color: "#e0e0e0",
  },
  eyeIcon: {
    padding: 8,
  },
  termsContainer: {
    marginBottom: 24,
  },
  termsText: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  termsLink: {
    color: "#5271FF",
    fontWeight: "500",
  },
  signupButton: {
    backgroundColor: "#5271FF",
    borderRadius: 12,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
    shadowColor: "#5271FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  signupButtonDisabled: {
    backgroundColor: "#8a9be0",
    shadowOpacity: 0.1,
  },
  signupButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  loginPrompt: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 24,
  },
  loginPromptText: {
    color: "#666",
    marginRight: 4,
  },
  loginLink: {
    color: "#5271FF",
    fontWeight: "500",
  },
  verifyEmailLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 40,
  },
  verifyEmailIcon: {
    marginRight: 8,
  },
  verifyEmailText: {
    color: "#5271FF",
    fontSize: 14,
    fontWeight: "500",
  },
  darkText: {
    color: "#e0e0e0",
  },
  darkSubText: {
    color: "#aaa",
  },
})

export default SignupScreen;