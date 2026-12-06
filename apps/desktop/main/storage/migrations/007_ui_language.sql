-- 界面语言独立于转写语言，保留已有设置并扩展 SQL 白名单。
ALTER TABLE app_settings RENAME TO app_settings_v6;

CREATE TABLE app_settings (
  key TEXT PRIMARY KEY NOT NULL CHECK(key IN (
    'microphoneDeviceId',
    'includeSystemAudio',
    'transcriptionModel',
    'transcriptionLanguage',
    'noteProvider',
    'noteModel',
    'uiLanguage'
  )),
  value TEXT NOT NULL CHECK(json_valid(value))
);

INSERT INTO app_settings(key, value) SELECT key, value FROM app_settings_v6;
INSERT INTO app_settings(key, value) VALUES('uiLanguage', '"zh"');
DROP TABLE app_settings_v6;
