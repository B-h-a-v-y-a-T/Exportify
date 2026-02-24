import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, X, Clock, Database } from 'lucide-react'
import { handleFileUpload } from '../services/excelLoader'
import { uploadAndScoreDataset } from '../services/scoringApiService'
import { useAuth } from '../contexts/AuthContext'

const DatasetUploader = ({ onDatasetLoaded }) => {
  const { token } = useAuth() || { token: null }
  const [uploading, setUploading] = useState(false)
  const [scoring, setScoring] = useState(false)
  const [uploadStatus, setUploadStatus] = useState(null) // 'success' | 'error' | null
  const [fileName, setFileName] = useState('')
  const [recordCount, setRecordCount] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')
  const [scoreStats, setScoreStats] = useState(null)
  const [existingFile, setExistingFile] = useState(null)
  const [loadingExisting, setLoadingExisting] = useState(false)
  const [showReplaceConfirm, setShowReplaceConfirm] = useState(false)

  // Check for existing files on mount
  useEffect(() => {
    const checkExistingFiles = async () => {
      if (!token) {
        console.log('No auth token available, skipping file check')
        return
      }

      try {
        const response = await fetch('http://localhost:5000/api/user-files', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })

        if (response.ok) {
          const data = await response.json()
          if (data.files && data.files.length > 0) {
            // Get the most recent file
            const latestFile = data.files[0]
            setExistingFile(latestFile)
            
            // Auto-load the latest file
            await loadExistingFile()
          }
        }
      } catch (error) {
        console.error('Error checking existing files:', error)
      }
    }

    checkExistingFiles()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const loadExistingFile = async () => {
    setLoadingExisting(true)
    try {
      const response = await fetch('http://localhost:5000/api/user-files/latest/load', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const result = await response.json()
        setFileName(result.file_name)
        setRecordCount(result.buyers_count)
        setScoreStats(result.score_stats)
        setUploadStatus('success')

        // Notify parent component
        if (onDatasetLoaded) {
          onDatasetLoaded({
            success: true,
            count: result.buyers_count,
            stats: result.score_stats
          })
        }

        console.log(`✓ Loaded existing file: ${result.file_name} (${result.buyers_count} buyers)`)
      } else {
        throw new Error('Failed to load existing file')
      }
    } catch (error) {
      console.error('Error loading existing file:', error)
      setErrorMessage('Failed to load existing file')
    } finally {
      setLoadingExisting(false)
    }
  }

  const handleFileChange = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    // Check file type
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ]
    
    if (!validTypes.includes(file.type) && !file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setUploadStatus('error')
      setErrorMessage('Please upload a valid Excel file (.xlsx or .xls)')
      return
    }

    setUploading(true)
    setUploadStatus(null)
    setFileName(file.name)

    try {
      // Step 1: Parse Excel file
      const buyers = await handleFileUpload(file)
      
      if (!buyers || buyers.length === 0) {
        throw new Error('No data found in the uploaded file')
      }

      setRecordCount(buyers.length)
      setUploading(false)
      
      // Step 2: Send to backend for scoring
      setScoring(true)
      console.log(`Sending ${buyers.length} buyers to backend for scoring...`)
      
      const result = await uploadAndScoreDataset(buyers, null, token)
      
      if (result.status === 'success') {
        setScoreStats(result.score_stats)
        setUploadStatus('success')
        
        // Update existing file info if persisted
        if (result.persisted && result.file_id) {
          setExistingFile({
            id: result.file_id,
            file_name: fileName,
            buyers_count: result.buyers_count,
            upload_date: new Date().toISOString(),
            score_stats: result.score_stats
          })
          console.log(`✓ File persisted to database (ID: ${result.file_id})`)
        }
        
        // Notify parent component that scoring is complete
        if (onDatasetLoaded) {
          onDatasetLoaded({ 
            success: true, 
            count: result.buyers_count,
            stats: result.score_stats 
          })
        }
        
        console.log(`✓ Successfully scored ${result.buyers_count} buyers`)
        console.log(`Score range: ${result.score_stats.min} - ${result.score_stats.max}`)
      } else {
        throw new Error(result.message || 'Scoring failed')
      }

    } catch (error) {
      console.error('Upload/Scoring error:', error)
      setUploadStatus('error')
      setErrorMessage(error.message || 'Failed to process and score data')
    } finally {
      setUploading(false)
      setScoring(false)
    }
  }

  const resetUpload = () => {
    setUploadStatus(null)
    setFileName('')
    setRecordCount(0)
    setErrorMessage('')
    setScoreStats(null)
  }

  return (
    <div className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center">
          <FileSpreadsheet className="w-5 h-5 text-cyan-400" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Dataset Upload</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">Upload EXIM_DatasetAlgo_Hackathon.xlsx</p>
        </div>
      </div>

      {/* Existing File Info (if loaded from database) */}
      {existingFile && uploadStatus === 'success' && !loadingExisting && (
        <div className="mb-4 p-4 glass rounded-xl border border-cyan-500/50 bg-cyan-500/10">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-cyan-400 mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-cyan-600 dark:text-cyan-400">
                  Previously Uploaded Dataset
                </span>
                <Clock className="w-4 h-4 text-gray-500" />
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  {new Date(existingFile.upload_date).toLocaleDateString()}
                </span>
              </div>
              <div className="text-xs text-gray-700 dark:text-gray-300">
                {fileName} • {recordCount.toLocaleString()} buyers
              </div>
              {scoreStats && (
                <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  Score range: {(scoreStats.min * 100).toFixed(1)}% - {(scoreStats.max * 100).toFixed(1)}% | 
                  Mean: {(scoreStats.mean * 100).toFixed(1)}%
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Loading existing file indicator */}
      {loadingExisting && (
        <div className="mb-4 p-4 glass rounded-xl border border-blue-500/50 bg-blue-500/10">
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-5 h-5 border-2 border-cyan-500 border-t-transparent rounded-full"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">Loading your existing dataset...</span>
          </div>
        </div>
      )}

      {/* Upload Area */}
      <div className="relative">
        <input
          type="file"
          id="dataset-upload"
          accept=".xlsx,.xls"
          onChange={handleFileChange}
          disabled={uploading}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />
        
        <label
          htmlFor="dataset-upload"
          className={`
            block border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300
            ${(uploading || scoring) ? 'border-blue-500 bg-blue-500/10' : 'border-gray-300 dark:border-gray-600 hover:border-cyan-500 dark:hover:border-cyan-500 hover:bg-cyan-500/5 cursor-pointer'}
            ${uploadStatus === 'success' ? 'border-green-500 bg-green-500/10' : ''}
            ${uploadStatus === 'error' ? 'border-red-500 bg-red-500/10' : ''}
          `}
        >
          {(uploading || scoring) && (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full mx-auto mb-4"
            />
          )}

          {!uploading && !scoring && uploadStatus === null && (
            <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          )}

          {!uploading && !scoring && uploadStatus === 'success' && (
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
          )}

          {!uploading && !scoring && uploadStatus === 'error' && (
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          )}

          <div className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
            {uploading && 'Parsing Excel file...'}
            {scoring && 'Scoring buyers with ML engine...'}
            {!uploading && !scoring && uploadStatus === null && (existingFile ? 'Upload new file to replace existing dataset' : 'Click to upload or drag and drop')}
            {uploadStatus === 'success' && `Successfully scored ${recordCount} buyers`}
            {uploadStatus === 'error' && 'Upload failed'}
          </div>

          {fileName && (
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              {fileName}
            </div>
          )}

          {uploadStatus === null && !uploading && (
            <div className="text-sm text-gray-500 dark:text-gray-500">
              Excel files only (.xlsx, .xls)
            </div>
          )}

          {uploadStatus === 'success' && (
            <div className="text-sm text-green-600 dark:text-green-400 mt-2">
              Data scored and ready for matching
              {scoreStats && (
                <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                  Score range: {(scoreStats.min * 100).toFixed(1)}% - {(scoreStats.max * 100).toFixed(1)}% | 
                  Mean: {(scoreStats.mean * 100).toFixed(1)}%
                </div>
              )}
            </div>
          )}

          {uploadStatus === 'error' && (
            <div className="text-sm text-red-600 dark:text-red-400 mt-2">
              {errorMessage}
            </div>
          )}
        </label>
      </div>

      {/* Actions */}
      {uploadStatus !== null && !uploading && (
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {uploadStatus === 'success' 
              ? 'Dataset is now active in all match engines'
              : 'Please try uploading again'
            }
          </div>
          <button
            onClick={resetUpload}
            className="text-sm flex items-center gap-2 px-4 py-2 rounded-lg glass border border-gray-200 dark:border-white/10 hover:border-cyan-500 transition-all"
          >
            <X className="w-4 h-4" />
            Clear
          </button>
        </div>
      )}

      {/* Expected Format Info */}
      <div className="mt-6 p-4 glass rounded-lg border border-gray-200 dark:border-white/10">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Expected Columns:</h4>
        <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
          <div>• Intent_Score, Response_Probability, Match_Confidence</div>
          <div>• Good_Payment_History, Prompt_Response, Engagement_Spike</div>
          <div>• Company, Country, Industry, Avg_Order_Tons, Revenue_Size_USD</div>
          <div>• Tariff_News, Currency_Fluctuation, StockMarket_Shock</div>
        </div>
      </div>
    </div>
  )
}

export default DatasetUploader
