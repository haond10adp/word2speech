import { TextToSpeechConverter } from './index';

async function convertFromFile() {
  console.log('=== Converting Words from Text File ===\n');

  const ttsConverter = new TextToSpeechConverter({
    language: 'en',
    outputDir: './audio_files',
    videoDir: './video_files',
    generateVideo: true,
  });

  const videoOptions = {
    width: 144,
    height: 144,
    backgroundColor: '#2d3748',
    textColor: '#edf2f7',
    fontSize: 14,
  };

  try {
    // Change this path to your text file
    const filePath = './sample-words.txt';

    console.log(`Reading words from: ${filePath}`);

    // Read words from file and convert to audio
    const audioFiles = await ttsConverter.convertWordsFromFile(filePath);

    // Convert audio files to videos if enabled
    if (ttsConverter['options'].generateVideo) {
      console.log('\nConverting audio files to videos...');
      const videoFiles = await ttsConverter.convertAudioFilesToVideos(
        audioFiles,
        videoOptions,
        (current, total, file) => {
          const word = require('path').basename(file, '.mp3');
          console.log(`Video: ${current}/${total} - "${word}"`);
        }
      );

      console.log('\n=== Results ===');
      console.log(`✅ Audio files: ${audioFiles.length}`);
      console.log(`✅ Video files: ${videoFiles.length}`);
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run if executed directly
if (require.main === module) {
  convertFromFile().catch(console.error);
}
