plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.pantherstudios.arcade"
    compileSdk = 35

    buildFeatures {
        buildConfig = true // for BuildConfig.VERSION_CODE in the update check
    }

    defaultConfig {
        applicationId = "com.pantherstudios.arcade"
        minSdk = 26
        targetSdk = 35
        versionCode = 100
        versionName = "0.1.6"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}