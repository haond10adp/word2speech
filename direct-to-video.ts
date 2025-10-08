import { TextToSpeechConverter } from './index';
import * as fs from 'fs';

async function directTextToVideo() {
  console.log('=== Direct Text to MP4 Conversion ===\n');

  const ttsConverter = new TextToSpeechConverter({
    language: 'en',
    videoDir: './video_files',
  });

  const videoOptions = {
    width: 144,
    height: 144,
    backgroundColor: '#1a202c',
    textColor: '#ffffff',
    fontSize: 16,
  };

  try {
    // Read words from text file
    const filePath = './sample-words.txt';
    console.log(`Reading words from: ${filePath}`);

    const content = fs.readFileSync(filePath, 'utf-8');
    const words = content
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    console.log(`Found ${words.length} words in file: ${filePath}`);
    console.log('Converting words directly to MP4 (no MP3 files created)...\n');

    const videoFiles = await ttsConverter.convertTextListToVideos(
      words,
      videoOptions,
      (current, total, word) => {
        console.log(`Direct conversion: ${current}/${total} - "${word}"`);
      }
    );

    console.log('\n=== Generated Video Files ===');
    videoFiles.forEach((file) => console.log(`  🎬 ${file}`));

    console.log(
      `\n✅ Successfully generated ${videoFiles.length} MP4 files directly from text!`
    );
    console.log('📝 Note: No intermediate MP3 files were created.');
  } catch (error) {
    console.error('Error during direct conversion:', error);
  }
}

// Export the function and run if executed directly
export { directTextToVideo };

if (require.main === module) {
  directTextToVideo().catch(console.error);
}
