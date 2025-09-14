import 'react-native';

declare module 'react-native' {
  export interface AlertOptions {
    type?: 'default' | 'success' | 'warning' | 'error' | 'emergency' | (string & {});
  }
}
