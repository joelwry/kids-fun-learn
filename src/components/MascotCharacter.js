import React from 'react';
import { View, Image, StyleSheet, Text } from 'react-native';

// You can replace this with your own mascot image in assets
const mascotImage = require('../../assets/logo.png');

export default function MascotCharacter({ speech }) {
  return (
    <View style={styles.container}>
      <Image source={mascotImage} style={styles.image} resizeMode="contain" />
      {speech ? (
        <View style={styles.speechBubble}>
          <Text style={styles.speechText}>{speech}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 16,
  },
  image: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#fffbe6',
    borderWidth: 2,
    borderColor: '#ffd700',
  },
  speechBubble: {
    backgroundColor: '#fffbe6',
    borderRadius: 16,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#ffd700',
    maxWidth: 220,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  speechText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
});
