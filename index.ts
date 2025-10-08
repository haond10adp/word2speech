import * as fs from 'fs';
import * as path from 'path';
import * as googleTTS from 'google-tts-api';
import axios from 'axios';
import ffmpeg from 'fluent-ffmpeg';

interface TTSOptions {
  language?: string;
  slow?: boolean;
  host?: string;
  timeout?: number;
  outputDir?: string;
  videoDir?: string;
  generateVideo?: boolean;
}

interface VideoOptions {
  width?: number;
  height?: number;
  backgroundColor?: string;
  textColor?: string;
  fontSize?: number;
  fontFamily?: string;
}

class TextToSpeechConverter {
  private options: Required<TTSOptions>;

  constructor(options: TTSOptions = {}) {
    this.options = {
      language: options.language || 'en',
      slow: options.slow || false,
      host: options.host || 'https://translate.google.com',
      timeout: options.timeout || 10000,
      outputDir: options.outputDir || './audio_files',
      videoDir: options.videoDir || './video_files',
      generateVideo: options.generateVideo || false,
    };
  }

  /**
   * Ensures the output directory exists
   */
  private ensureOutputDirectory(): void {
    if (!fs.existsSync(this.options.outputDir)) {
      fs.mkdirSync(this.options.outputDir, { recursive: true });
      console.log(`Created output directory: ${this.options.outputDir}`);
    }
  }

  /**
   * Ensures the video output directory exists
   */
  private ensureVideoDirectory(): void {
    if (!fs.existsSync(this.options.videoDir)) {
      fs.mkdirSync(this.options.videoDir, { recursive: true });
      console.log(`Created video directory: ${this.options.videoDir}`);
    }
  }

  /**
   * Sanitizes filename to remove invalid characters
   */
  private sanitizeFileName(text: string): string {
    return text.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  }

  /**
   * Downloads audio data and saves it to a file
   */
  private async downloadAudio(url: string, filePath: string): Promise<void> {
    try {
      const response = await axios({
        method: 'GET',
        url: url,
        responseType: 'stream',
        timeout: this.options.timeout,
      });

      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);

      return new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
      });
    } catch (error) {
      throw new Error(`Failed to download audio for ${filePath}: ${error}`);
    }
  }

  /**
   * Converts a single word to speech and saves as audio file
   */
  async convertWordToAudio(
    word: string,
    customFileName?: string
  ): Promise<string> {
    try {
      // Generate TTS URL
      const ttsUrl = googleTTS.getAudioUrl(word, {
        lang: this.options.language,
        slow: this.options.slow,
        host: this.options.host,
      });

      // Create filename
      const fileName = customFileName || this.sanitizeFileName(word);
      const filePath = path.join(this.options.outputDir, `${fileName}.mp3`);

      // Download and save audio
      await this.downloadAudio(ttsUrl, filePath);

      console.log(`✓ Generated audio for "${word}" -> ${filePath}`);
      return filePath;
    } catch (error) {
      console.error(`✗ Failed to generate audio for "${word}":`, error);
      throw error;
    }
  }

  /**
   * Converts a list of words to individual audio files
   */
  async convertWordsToAudio(
    words: string[],
    onProgress?: (current: number, total: number, word: string) => void
  ): Promise<string[]> {
    this.ensureOutputDirectory();

    const results: string[] = [];
    const total = words.length;

    console.log(`Starting conversion of ${total} words...`);

    for (let i = 0; i < words.length; i++) {
      const word = words[i].trim();

      if (!word) {
        console.warn(`Skipping empty word at index ${i}`);
        continue;
      }

      if (onProgress) {
        onProgress(i + 1, total, word);
      }

      try {
        const filePath = await this.convertWordToAudio(word);
        results.push(filePath);

        // Small delay to avoid overwhelming the service
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Failed to convert word "${word}":`, error);
        // Continue with next word instead of stopping
      }
    }

    console.log(
      `\nCompleted! Generated ${results.length} audio files in "${this.options.outputDir}"`
    );
    return results;
  }

  /**
   * Converts words from a text file (one word per line)
   */
  async convertWordsFromFile(filePath: string): Promise<string[]> {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const words = content
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      console.log(`Found ${words.length} words in file: ${filePath}`);
      return await this.convertWordsToAudio(words);
    } catch (error) {
      throw new Error(`Failed to read words from file ${filePath}: ${error}`);
    }
  }

  /**
   * Lists all generated audio files
   */
  listGeneratedFiles(): string[] {
    if (!fs.existsSync(this.options.outputDir)) {
      return [];
    }

    return fs
      .readdirSync(this.options.outputDir)
      .filter((file) => file.endsWith('.mp3'))
      .map((file) => path.join(this.options.outputDir, file));
  }

  /**
   * Cleans up all generated audio files
   */
  cleanupFiles(): void {
    const files = this.listGeneratedFiles();
    files.forEach((file) => {
      fs.unlinkSync(file);
      console.log(`Deleted: ${file}`);
    });

    if (files.length > 0) {
      console.log(`Cleaned up ${files.length} audio files`);
    }
  }

  /**
   * Converts an MP3 audio file to a minimal MP4 video with text overlay
   */
  async convertAudioToVideo(
    audioFilePath: string,
    word?: string,
    videoOptions: VideoOptions = {}
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      this.ensureVideoDirectory();

      const options = {
        width: videoOptions.width || 144,
        height: videoOptions.height || 144,
        backgroundColor: videoOptions.backgroundColor || '#000000',
        textColor: videoOptions.textColor || '#FFFFFF',
        fontSize: videoOptions.fontSize || 18,
        fontFamily: videoOptions.fontFamily || 'Arial',
      };

      const audioFileName = path.basename(audioFilePath, '.mp3');
      const videoFilePath = path.join(
        this.options.videoDir,
        `${audioFileName}.mp4`
      );

      // Create video with colored background and text overlay
      const command = ffmpeg();

      // Add audio input
      command.input(audioFilePath);

      // Add colored background as video input
      command
        .input(
          `color=c=${options.backgroundColor}:size=${options.width}x${options.height}:duration=10`
        )
        .inputFormat('lavfi');

      // Apply text overlay if word is provided
      if (word) {
        // Escape special characters in text and add text overlay with background box
        const escapedWord = word.replace(/'/g, "\\'").replace(/:/g, '\\:');
        command.videoFilter(
          `drawtext=text='${escapedWord}':fontsize=${options.fontSize}:fontcolor=${options.textColor}:x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.5:boxborderw=5`
        );
      }

      // Set output options for better compatibility and quality
      command
        .outputOptions([
          '-c:v',
          'libx264',
          '-c:a',
          'aac',
          '-b:a',
          '64k',
          '-b:v',
          '300k', // Increased video bitrate for better quality
          '-preset',
          'fast', // Better compatibility than ultrafast
          '-crf',
          '23', // Better quality setting
          '-shortest',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart', // Better web/mobile compatibility
          '-profile:v',
          'baseline', // Better compatibility with older devices
          '-level',
          '3.0', // Compatibility level
        ])
        .output(videoFilePath)
        .on('end', () => {
          console.log(
            `✓ Generated video for "${
              word || audioFileName
            }" -> ${videoFilePath}`
          );
          resolve(videoFilePath);
        })
        .on('error', (err: any) => {
          console.error(
            `✗ Failed to generate video for "${word || audioFileName}":`,
            err
          );
          reject(err);
        })
        .run();
    });
  }

  /**
   * Direct text-to-MP4 conversion without intermediate MP3 file
   */
  async convertTextToVideo(
    word: string,
    videoOptions: VideoOptions = {},
    customFileName?: string
  ): Promise<string> {
    return new Promise(async (resolve, reject) => {
      try {
        this.ensureVideoDirectory();

        const options = {
          width: videoOptions.width || 144,
          height: videoOptions.height || 144,
          backgroundColor: videoOptions.backgroundColor || '#000000',
          textColor: videoOptions.textColor || '#FFFFFF',
          fontSize: videoOptions.fontSize || 18,
          fontFamily: videoOptions.fontFamily || 'Arial',
        };

        // Generate TTS URL
        const ttsUrl = googleTTS.getAudioUrl(word, {
          lang: this.options.language,
          slow: this.options.slow,
          host: this.options.host,
        });

        // Create filename
        const fileName = customFileName || this.sanitizeFileName(word);
        const videoFilePath = path.join(
          this.options.videoDir,
          `${fileName}.mp4`
        );

        // Create video directly from TTS URL without saving MP3
        const command = ffmpeg();

        // Add TTS audio directly from URL
        command.input(ttsUrl);

        // Add colored background as video input
        command
          .input(
            `color=c=${options.backgroundColor}:size=${options.width}x${options.height}:duration=10`
          )
          .inputFormat('lavfi');

        // Apply text overlay if word is provided
        if (word) {
          const escapedWord = word.replace(/'/g, "\\'").replace(/:/g, '\\:');
          command.videoFilter(
            `drawtext=text='${escapedWord}':fontsize=${options.fontSize}:fontcolor=${options.textColor}:x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.5:boxborderw=5`
          );
        }

        // Set output options for better compatibility and quality
        command
          .outputOptions([
            '-c:v',
            'libx264',
            '-c:a',
            'aac',
            '-b:a',
            '64k',
            '-b:v',
            '300k',
            '-preset',
            'fast',
            '-crf',
            '23',
            '-shortest',
            '-pix_fmt',
            'yuv420p',
            '-movflags',
            '+faststart',
            '-profile:v',
            'baseline',
            '-level',
            '3.0',
          ])
          .output(videoFilePath)
          .on('end', () => {
            console.log(
              `✓ Generated video directly for "${word}" -> ${videoFilePath}`
            );
            resolve(videoFilePath);
          })
          .on('error', (err: any) => {
            console.error(
              `✗ Failed to generate video directly for "${word}":`,
              err
            );
            reject(err);
          })
          .run();
      } catch (error) {
        console.error(
          `✗ Failed to generate video directly for "${word}":`,
          error
        );
        reject(error);
      }
    });
  }

  /**
   * Direct text-to-MP4 conversion for multiple words
   */
  async convertTextListToVideos(
    words: string[],
    videoOptions: VideoOptions = {},
    onProgress?: (current: number, total: number, word: string) => void
  ): Promise<string[]> {
    this.ensureVideoDirectory();

    const results: string[] = [];
    const total = words.length;

    console.log(
      `Starting direct text-to-video conversion for ${total} words...`
    );

    for (let i = 0; i < words.length; i++) {
      const word = words[i].trim();

      if (!word) {
        console.warn(`Skipping empty word at index ${i}`);
        continue;
      }

      if (onProgress) {
        onProgress(i + 1, total, word);
      }

      try {
        const videoPath = await this.convertTextToVideo(word, videoOptions);
        results.push(videoPath);

        // Small delay to avoid overwhelming the service
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (error) {
        console.error(
          `Failed to convert word "${word}" directly to video:`,
          error
        );
        // Continue with next word instead of stopping
      }
    }

    console.log(
      `\nCompleted direct conversion! Generated ${results.length} video files in "${this.options.videoDir}"`
    );
    return results;
  }

  /**
   * Converts multiple MP3 files to MP4 videos
   */
  async convertAudioFilesToVideos(
    audioFiles: string[],
    videoOptions: VideoOptions = {},
    onProgress?: (current: number, total: number, file: string) => void
  ): Promise<string[]> {
    this.ensureVideoDirectory();

    const results: string[] = [];
    const total = audioFiles.length;

    console.log(`Starting video conversion of ${total} audio files...`);

    for (let i = 0; i < audioFiles.length; i++) {
      const audioFile = audioFiles[i];
      const audioFileName = path.basename(audioFile, '.mp3');

      if (onProgress) {
        onProgress(i + 1, total, audioFile);
      }

      try {
        const videoPath = await this.convertAudioToVideo(
          audioFile,
          audioFileName,
          videoOptions
        );
        results.push(videoPath);
      } catch (error) {
        console.error(
          `Failed to convert audio file "${audioFile}" to video:`,
          error
        );
        // Continue with next file instead of stopping
      }
    }

    console.log(
      `\nCompleted video conversion! Generated ${results.length} video files in "${this.options.videoDir}"`
    );
    return results;
  }

  /**
   * Lists all generated video files
   */
  listGeneratedVideoFiles(): string[] {
    if (!fs.existsSync(this.options.videoDir)) {
      return [];
    }

    return fs
      .readdirSync(this.options.videoDir)
      .filter((file) => file.endsWith('.mp4'))
      .map((file) => path.join(this.options.videoDir, file));
  }

  /**
   * Cleans up all generated video files
   */
  cleanupVideoFiles(): void {
    const files = this.listGeneratedVideoFiles();
    files.forEach((file) => {
      fs.unlinkSync(file);
      console.log(`Deleted video: ${file}`);
    });

    if (files.length > 0) {
      console.log(`Cleaned up ${files.length} video files`);
    }
  }

  /**
   * Full workflow: converts words to audio and optionally to video
   */
  async convertWordsToAudioAndVideo(
    words: string[],
    videoOptions: VideoOptions = {},
    onProgress?: (
      current: number,
      total: number,
      word: string,
      stage: 'audio' | 'video'
    ) => void
  ): Promise<{ audioFiles: string[]; videoFiles: string[] }> {
    console.log(
      `Starting full conversion workflow for ${words.length} words...`
    );

    // First convert to audio
    const audioFiles = await this.convertWordsToAudio(
      words,
      (current, total, word) => {
        if (onProgress) onProgress(current, total, word, 'audio');
      }
    );

    let videoFiles: string[] = [];

    // Then convert to video if enabled
    if (this.options.generateVideo) {
      videoFiles = await this.convertAudioFilesToVideos(
        audioFiles,
        videoOptions,
        (current, total, file) => {
          const word = path.basename(file, '.mp3');
          if (onProgress) onProgress(current, total, word, 'video');
        }
      );
    }

    return { audioFiles, videoFiles };
  }
}

// Example usage and demonstration
async function demonstrateUsage() {
  console.log('=== Text to Speech & Video Converter Demo ===\n');

  // Create converter instance with video generation enabled
  const ttsConverter = new TextToSpeechConverter({
    language: 'en',
    slow: false,
    outputDir: './audio_files',
    videoDir: './video_files',
    generateVideo: true,
  });

  // Example word list
  const words = ['hello', 'world', 'javascript', 'typescript', 'programming'];

  // Video customization options
  const videoOptions = {
    width: 144,
    height: 144,
    backgroundColor: '#1e1e1e',
    textColor: '#ffffff',
    fontSize: 16,
    fontFamily: 'Arial',
  };

  try {
    console.log('Starting full audio + video conversion workflow...\n');

    // Convert words to both audio and video
    const result = await ttsConverter.convertWordsToAudioAndVideo(
      words,
      videoOptions,
      (current, total, word, stage) => {
        console.log(
          `${stage.toUpperCase()} Progress: ${current}/${total} - Processing "${word}"`
        );
      }
    );

    // List generated files
    console.log('\n=== Generated Audio Files ===');
    result.audioFiles.forEach((file) => console.log(`  🎵 ${file}`));

    console.log('\n=== Generated Video Files ===');
    result.videoFiles.forEach((file) => console.log(`  🎬 ${file}`));

    console.log(
      `\n✅ Successfully generated ${result.audioFiles.length} audio files and ${result.videoFiles.length} video files!`
    );
  } catch (error) {
    console.error('Error during conversion:', error);
  }
}

// Demonstration of individual video conversion
async function demonstrateVideoConversion() {
  console.log('\n=== Individual Video Conversion Demo ===\n');

  const ttsConverter = new TextToSpeechConverter({
    videoDir: './video_files',
  });

  // Assuming we have some audio files from previous conversion
  const audioFiles = ttsConverter.listGeneratedFiles();

  if (audioFiles.length > 0) {
    console.log(
      `Found ${audioFiles.length} audio files to convert to video...`
    );

    const videoOptions = {
      width: 144,
      height: 144,
      backgroundColor: '#2d3748',
      textColor: '#edf2f7',
      fontSize: 14,
    };

    try {
      const videoFiles = await ttsConverter.convertAudioFilesToVideos(
        audioFiles.slice(0, 3), // Convert first 3 files as example
        videoOptions,
        (current, total, file) => {
          const word = path.basename(file, '.mp3');
          console.log(`Video conversion: ${current}/${total} - "${word}"`);
        }
      );

      console.log('\nGenerated video files:');
      videoFiles.forEach((file) => console.log(`  🎬 ${file}`));
    } catch (error) {
      console.error('Error during video conversion:', error);
    }
  } else {
    console.log('No audio files found. Run audio conversion first.');
  }
}

// Export the class and interfaces
export { TextToSpeechConverter, TTSOptions, VideoOptions };

// Run demo if this file is executed directly
if (require.main === module) {
  demonstrateUsage().catch(console.error);
}
