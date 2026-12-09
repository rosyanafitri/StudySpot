import React, { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';

export default function Feedback() {
    const [feedback, setFeedback] = useState('');

    const handleSubmit = () => {
        if (!feedback.trim()) {
            Alert.alert('Peringatan', 'Silahkan isi feedback kamu terlebih dahulu!');
            return;
        }

        if (feedback.length < 10) {
            Alert.alert('Peringatan', 'Feedback minimal 10 karakter!');
            return;
        }

        setFeedback('');
        Alert.alert('Berhasil', 'Feedback berhasil dikirim!');
    };

    return (
        <View>
            <TextInput
                value={feedback}
                onChangeText={setFeedback}
                onSubmitEditing={handleSubmit}
                placeholder="Masukkan feedback"
            />
        </View>
    );
}
