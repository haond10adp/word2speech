# Text to Speech & Video Converter

A TypeScript/Node.js application that converts a list of words into individual audio files and minimal MP4 video files using Google's Text-to-Speech API and FFmpeg.

## Features

- ✅ Convert individual words to MP3 audio files
- ✅ Convert MP3 files to minimal 240x320 MP4 videos with text overlays
- ✅ Batch processing of word lists for both audio and video
- ✅ Progress tracking with callbacks for both conversions
- ✅ Configurable language and speech speed
- ✅ Customizable video options (resolution, colors, fonts)
- ✅ File management utilities (cleanup, listing) for both audio and video
- ✅ Support for reading words from text files
- ✅ Automatic directory creation
- ✅ Error handling and retry logic
- ✅ Full workflow integration (audio + video in one command)

## Installation

### Prerequisites

- Node.js (v16 or higher)
- FFmpeg installed on your system (required for video conversion)

**Install FFmpeg:**

- **macOS**: `brew install ffmpeg`
- **Ubuntu/Debian**: `sudo apt install ffmpeg`
- **Windows**: Download from [ffmpeg.org](https://ffmpeg.org/download.html)

### Install Dependencies

```bash
npm install
```

## Usage

### Basic Audio Only

```typescript
import { TextToSpeechConverter } from './index';

const ttsConverter = new TextToSpeechConverter({
  language: 'en',
  slow: false,
  outputDir: './audio_files',
});

const words = ['hello', 'world', 'javascript'];
await ttsConverter.convertWordsToAudio(words);
```

### Audio + Video Conversion

```typescript
import { TextToSpeechConverter } from './index';

const ttsConverter = new TextToSpeechConverter({
  language: 'en',
  outputDir: './audio_files',
  videoDir: './video_files',
  generateVideo: true, // Enable automatic video generation
});

// Convert words to both audio and video files
const result = await ttsConverter.convertWordsToAudioAndVideo(
  ['hello', 'world', 'javascript'],
  {
    width: 240,
    height: 320,
    backgroundColor: '#1e1e1e',
    textColor: '#ffffff',
    fontSize: 20,
  }
);

console.log('Audio files:', result.audioFiles);
console.log('Video files:', result.videoFiles);
```

### Convert Existing Audio to Video

```typescript
// Convert existing MP3 files to MP4 videos
const audioFiles = ttsConverter.listGeneratedFiles();
const videoFiles = await ttsConverter.convertAudioFilesToVideos(audioFiles, {
  width: 240,
  height: 320,
  backgroundColor: '#2d3748',
  textColor: '#edf2f7',
  fontSize: 18,
});
```

### Advanced Usage with Progress Tracking

```typescript
const words = ['apple', 'banana', 'cherry', 'date', 'elderberry'];

// Audio and video conversion with progress tracking
await ttsConverter.convertWordsToAudioAndVideo(
  words,
  { width: 240, height: 320 },
  (current, total, word, stage) => {
    console.log(`${stage.toUpperCase()}: ${current}/${total} - "${word}"`);
  }
);

// Audio only with progress tracking
await ttsConverter.convertWordsToAudio(words, (current, total, word) => {
  console.log(`Converting ${current}/${total}: "${word}"`);
});
```

### Convert Words from Text File

Create a text file with one word per line:

```
hello
world
programming
computer
science
```

Then convert:

```typescript
await ttsConverter.convertWordsFromFile('./words.txt');
```

### Configuration Options

#### TTS Options

```typescript
const ttsOptions = {
  language: 'en', // Language code (en, es, fr, de, etc.)
  slow: false, // Slow speech rate
  outputDir: './audio_files', // Output directory for audio files
  videoDir: './video_files', // Output directory for video files
  generateVideo: true, // Enable automatic video generation
  timeout: 10000, // Request timeout in milliseconds
};

const ttsConverter = new TextToSpeechConverter(ttsOptions);
```

#### Video Options

```typescript
const videoOptions = {
  width: 240, // Video width in pixels
  height: 320, // Video height in pixels
  backgroundColor: '#000000', // Background color (hex)
  textColor: '#FFFFFF', // Text color (hex)
  fontSize: 24, // Font size for text overlay
  fontFamily: 'Arial', // Font family for text
};

// Use with video conversion methods
await ttsConverter.convertAudioToVideo(audioFile, word, videoOptions);
```

### File Management

```typescript
// List all generated audio files
const audioFiles = ttsConverter.listGeneratedFiles();
console.log('Audio files:', audioFiles);

// List all generated video files
const videoFiles = ttsConverter.listGeneratedVideoFiles();
console.log('Video files:', videoFiles);

// Clean up all audio files
ttsConverter.cleanupFiles();

// Clean up all video files
ttsConverter.cleanupVideoFiles();
```

## Running the Demo

```bash
npm start
```

This will run the demonstration with a sample word list showing both audio and video conversion processes. The demo will:

1. Convert 5 sample words to MP3 audio files
2. Convert those audio files to 240x320 MP4 video files with text overlays
3. Display progress for both conversion stages
4. List all generated files

## Development

```bash
# Run in development mode with auto-reload
npm run dev

# Build TypeScript
npm run build
```

## API Reference

### TextToSpeechConverter Class

#### Constructor

```typescript
new TextToSpeechConverter(options?: TTSOptions)
```

#### Audio Methods

- `convertWordToAudio(word: string, customFileName?: string): Promise<string>`
- `convertWordsToAudio(words: string[], onProgress?: Function): Promise<string[]>`
- `convertWordsFromFile(filePath: string): Promise<string[]>`
- `listGeneratedFiles(): string[]`
- `cleanupFiles(): void`

#### Video Methods

- `convertAudioToVideo(audioFilePath: string, word?: string, videoOptions?: VideoOptions): Promise<string>`
- `convertAudioFilesToVideos(audioFiles: string[], videoOptions?: VideoOptions, onProgress?: Function): Promise<string[]>`
- `listGeneratedVideoFiles(): string[]`
- `cleanupVideoFiles(): void`

#### Combined Workflow Methods

- `convertWordsToAudioAndVideo(words: string[], videoOptions?: VideoOptions, onProgress?: Function): Promise<{audioFiles: string[], videoFiles: string[]}>`

#### Interfaces

```typescript
interface TTSOptions {
  language?: string; // Default: 'en'
  slow?: boolean; // Default: false
  host?: string; // Default: 'https://translate.google.com'
  timeout?: number; // Default: 10000
  outputDir?: string; // Default: './audio_files'
  videoDir?: string; // Default: './video_files'
  generateVideo?: boolean; // Default: false
}

interface VideoOptions {
  width?: number; // Default: 240
  height?: number; // Default: 320
  backgroundColor?: string; // Default: '#000000'
  textColor?: string; // Default: '#FFFFFF'
  fontSize?: number; // Default: 24
  fontFamily?: string; // Default: 'Arial'
}
```

## Supported Languages

The converter supports all languages supported by Google Translate TTS:

- English (en)
- Spanish (es)
- French (fr)
- German (de)
- Italian (it)
- Portuguese (pt)
- Russian (ru)
- Japanese (ja)
- Korean (ko)
- Chinese (zh)
- And many more...

## Error Handling

The converter includes comprehensive error handling:

- Network timeouts
- Invalid audio URLs
- File system errors
- Invalid language codes

Failed conversions are logged but don't stop the batch process.

## Output

## Output

### Audio Files

Audio files are saved as MP3 format in the specified output directory.

### Video Files

Video files are saved as MP4 format with the following specifications:

- **Resolution**: 240x320 pixels (customizable)
- **Video codec**: H.264 (libx264)
- **Audio codec**: AAC
- **Bitrate**: 100k video, 64k audio (optimized for minimal file size)
- **Background**: Solid color with customizable text overlay
- **Text**: Word displayed in center with customizable font and color

File names are sanitized versions of the input words (special characters replaced with underscores).

Example output structure:

```
project/
├── audio_files/
│   ├── hello.mp3
│   ├── world.mp3
│   ├── javascript.mp3
│   └── programming.mp3
└── video_files/
    ├── hello.mp4
    ├── world.mp4
    ├── javascript.mp4
    └── programming.mp4
```

## License

MIT
