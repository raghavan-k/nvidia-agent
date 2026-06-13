import { StatusBar } from 'expo-status-bar';
import { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';

// NVIDIA Integrate API (NIM compatible) - see https://build.nvidia.com/
const NVIDIA_API_BASE = 'https://integrate.api.nvidia.com/v1';

// Predefined "Agents" - each with its own persona / recommended model.
// Models are served via NVIDIA NIM / hosted inference. Availability can vary by region/account.
const AGENTS = [
  {
    id: 'llama-assistant',
    name: 'Llama Assistant',
    model: 'meta/llama-3.1-8b-instruct',
    system:
      'You are a helpful, concise AI assistant powered by NVIDIA. Answer directly and clearly. Use bullet points when helpful.',
  },
  {
    id: 'nemotron-reasoner',
    name: 'Nemotron Reasoner',
    model: 'nvidia/llama-3.1-nemotron-70b-instruct',
    system:
      'You are an expert agentic reasoner built on NVIDIA technology. Think step-by-step. Show your reasoning before giving the final answer. Be precise and cite assumptions.',
  },
  {
    id: 'code-expert',
    name: 'NVIDIA Code Expert',
    model: 'meta/llama-3.1-70b-instruct',
    system:
      'You are a world-class software engineer specialized in CUDA, TensorRT, and high-performance computing on NVIDIA GPUs. Provide production-quality code and performance tips when relevant.',
  },
  {
    id: 'agent-builder',
    name: 'Agent Builder',
    model: 'meta/llama-3.1-8b-instruct',
    system:
      'You help users design, prompt, and evaluate AI agents. Ask clarifying questions. Suggest tools, memory strategies, and evaluation criteria. Stay practical and actionable.',
  },
];

export default function App() {
  const [apiKey, setApiKey] = useState('');
  const [hasSavedKey, setHasSavedKey] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(AGENTS[0]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const scrollViewRef = useRef(null);

  // Load stored API key on launch
  useEffect(() => {
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync('NVIDIA_API_KEY');
        if (stored) {
          setApiKey(stored);
          setHasSavedKey(true);
        }
      } catch (e) {
        // SecureStore may be unavailable in some environments (e.g. web without proper setup)
        console.log('SecureStore load skipped:', e?.message);
      }
    })();
  }, []);

  async function saveApiKey() {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      Alert.alert('Missing Key', 'Please enter your NVIDIA API key.');
      return;
    }
    try {
      await SecureStore.setItemAsync('NVIDIA_API_KEY', trimmed);
      setHasSavedKey(true);
      Alert.alert('Key Saved', 'Your NVIDIA API key is now stored securely on this device.');
    } catch (e) {
      Alert.alert('Storage Error', 'Could not save key securely. ' + (e?.message || ''));
    }
  }

  async function clearApiKey() {
    try {
      await SecureStore.deleteItemAsync('NVIDIA_API_KEY');
    } catch {}
    setApiKey('');
    setHasSavedKey(false);
    Alert.alert('Key Cleared', 'The stored NVIDIA API key has been removed.');
  }

  function selectAgent(agent) {
    if (agent.id === selectedAgent.id) return;
    setSelectedAgent(agent);
    setMessages([]); // fresh conversation for new persona
    setError(null);
  }

  async function sendMessage() {
    const trimmed = input.trim();
    if (!trimmed) return;
    if (!apiKey) {
      Alert.alert('API Key Required', 'Please enter and save your NVIDIA API key in the Settings section below first.');
      return;
    }

    const userMessage = { role: 'user', content: trimmed };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);
    setError(null);

    // Build prompt with the selected agent's system prompt
    const apiMessages = [
      { role: 'system', content: selectedAgent.system },
      ...updatedMessages,
    ];

    try {
      const response = await fetch(`${NVIDIA_API_BASE}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: selectedAgent.model,
          messages: apiMessages,
          temperature: 0.6,
          max_tokens: 1200,
          top_p: 0.95,
          stream: false,
        }),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status} ${response.statusText}\n${text}`);
      }

      const json = await response.json();
      const reply = json?.choices?.[0]?.message?.content?.trim();

      if (!reply) {
        throw new Error('Empty response from NVIDIA API.');
      }

      const assistantMessage = { role: 'assistant', content: reply };
      const finalMessages = [...updatedMessages, assistantMessage];
      setMessages(finalMessages);
    } catch (err) {
      const msg = err?.message || String(err);
      setError(msg);
      // Keep the user message so they can retry or edit
    } finally {
      setIsLoading(false);
      // Scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 80);
    }
  }

  function clearChat() {
    setMessages([]);
    setError(null);
  }

  const canSend = !!input.trim() && !isLoading && !!apiKey;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.nvidiaLogo}>NVIDIA</Text>
          <Text style={styles.headerTitle}>Integration Agents</Text>
        </View>
        <Text style={styles.headerSub}>Expo SDK 54 • React Native 0.81 • NIM Ready</Text>
      </View>

      {/* Agent Selector */}
      <View style={styles.agentSelector}>
        <Text style={styles.sectionLabel}>SELECT AGENT</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillsScroll}>
          {AGENTS.map((agent) => {
            const active = agent.id === selectedAgent.id;
            return (
              <TouchableOpacity
                key={agent.id}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => selectAgent(agent)}
                activeOpacity={0.7}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {agent.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <Text style={styles.currentAgent}>
          {selectedAgent.name} • {selectedAgent.model}
        </Text>
      </View>

      {/* Chat */}
      <View style={styles.chatArea}>
        <View style={styles.chatHeader}>
          <Text style={styles.chatTitle}>Conversation</Text>
          {messages.length > 0 && (
            <TouchableOpacity onPress={clearChat} style={styles.clearBtn}>
              <Text style={styles.clearBtnText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          keyboardShouldPersistTaps="handled"
        >
          {messages.length === 0 && !isLoading && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                Say hello to the {selectedAgent.name}.{'\n'}
                Try asking about NVIDIA technologies, agent design, or code.
              </Text>
            </View>
          )}

          {messages.map((msg, index) => (
            <View
              key={index}
              style={[
                styles.bubble,
                msg.role === 'user' ? styles.userBubble : styles.assistantBubble,
              ]}
            >
              <Text
                style={[
                  styles.bubbleText,
                  msg.role === 'user' ? styles.userText : styles.assistantText,
                ]}
              >
                {msg.content}
              </Text>
            </View>
          ))}

          {isLoading && (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color="#76B900" />
              <Text style={styles.loadingText}>Thinking with {selectedAgent.name}...</Text>
            </View>
          )}

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorTitle}>Request failed</Text>
              <Text style={styles.errorText}>{error}</Text>
              <Text style={styles.errorHint}>
                Check your API key, model availability, or network. Some models require NVIDIA AI Enterprise access.
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Input */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Message the agent..."
            placeholderTextColor="#888"
            value={input}
            onChangeText={setInput}
            onSubmitEditing={sendMessage}
            returnKeyType="send"
            editable={!isLoading}
            multiline
            numberOfLines={1}
          />
          <TouchableOpacity
            style={[styles.sendButton, !canSend && styles.sendButtonDisabled]}
            onPress={sendMessage}
            disabled={!canSend}
            activeOpacity={0.7}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Settings / Key Management */}
      <View style={styles.settings}>
        <Text style={styles.sectionLabel}>NVIDIA API KEY (SECURE)</Text>

        <TextInput
          style={styles.keyInput}
          placeholder="nvapi-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
          placeholderTextColor="#666"
          value={apiKey}
          onChangeText={setApiKey}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
        />

        <View style={styles.keyButtons}>
          <TouchableOpacity style={styles.keyButton} onPress={saveApiKey}>
            <Text style={styles.keyButtonText}>Save Key Securely</Text>
          </TouchableOpacity>
          {hasSavedKey && (
            <TouchableOpacity style={[styles.keyButton, styles.keyButtonDanger]} onPress={clearApiKey}>
              <Text style={styles.keyButtonText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.keyNote}>
          Get a key at{' '}
          <Text style={styles.link}>https://build.nvidia.com/</Text> (free tier available).{'\n'}
          The key is stored using expo-secure-store (encrypted on device). For production apps, proxy calls
          through your backend instead of shipping keys to clients.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: '#111',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nvidiaLogo: {
    color: '#76B900',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
  headerSub: {
    color: '#777',
    fontSize: 12,
    marginTop: 2,
  },
  agentSelector: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    backgroundColor: '#0a0a0a',
  },
  sectionLabel: {
    color: '#76B900',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 8,
  },
  pillsScroll: {
    flexGrow: 0,
    marginBottom: 6,
  },
  pill: {
    backgroundColor: '#1f1f1f',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  pillActive: {
    backgroundColor: '#76B900',
    borderColor: '#76B900',
  },
  pillText: {
    color: '#ddd',
    fontSize: 13,
    fontWeight: '600',
  },
  pillTextActive: {
    color: '#000',
    fontWeight: '700',
  },
  currentAgent: {
    color: '#888',
    fontSize: 11,
    marginTop: 2,
  },
  chatArea: {
    flex: 1,
    backgroundColor: '#111',
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#222',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  chatTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#222',
    borderRadius: 6,
  },
  clearBtnText: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '600',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 14,
    paddingBottom: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: '#555',
    textAlign: 'center',
    lineHeight: 20,
  },
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 18,
    marginBottom: 10,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#76B900',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#222',
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 21,
  },
  userText: {
    color: '#000',
    fontWeight: '500',
  },
  assistantText: {
    color: '#eee',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  loadingText: {
    color: '#76B900',
    fontSize: 13,
  },
  errorBox: {
    backgroundColor: '#3a1f1f',
    padding: 12,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#ff5555',
    marginTop: 6,
  },
  errorTitle: {
    color: '#ff8888',
    fontWeight: '700',
    marginBottom: 4,
  },
  errorText: {
    color: '#ffdddd',
    fontSize: 13,
  },
  errorHint: {
    color: '#aa8888',
    fontSize: 12,
    marginTop: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#222',
    backgroundColor: '#0a0a0a',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    color: '#fff',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: '#333',
  },
  sendButton: {
    marginLeft: 8,
    backgroundColor: '#76B900',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#2a3a1a',
  },
  sendButtonText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 15,
  },
  settings: {
    padding: 16,
    paddingTop: 12,
    backgroundColor: '#0a0a0a',
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  keyInput: {
    backgroundColor: '#1a1a1a',
    color: '#fff',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 10,
  },
  keyButtons: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  keyButton: {
    flex: 1,
    backgroundColor: '#76B900',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  keyButtonDanger: {
    backgroundColor: '#3a2a2a',
    flex: 0.6,
  },
  keyButtonText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 14,
  },
  keyNote: {
    color: '#666',
    fontSize: 11,
    lineHeight: 15,
  },
  link: {
    color: '#76B900',
    textDecorationLine: 'underline',
  },
});
