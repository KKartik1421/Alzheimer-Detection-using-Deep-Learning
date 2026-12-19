Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "Starting LEAD Training Pipeline on L200 (APAVA Dataset)" -ForegroundColor Green
Write-Host "(The included APAVA data is already filtered. Only if you replace it with raw data from the original source, run data_preprocessing\APAVA\filter_apava_l200.py first.)" -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Cyan

& ".\.venv\Scripts\python.exe" run.py `
  --method LEADv2 `
  --task_name supervised `
  --is_training 1 `
  --root_path ./dataset/L200/ `
  --model_id S-APAVA-Run `
  --model LEADv2 `
  --data MultiDatasets `
  --training_datasets APAVA `
  --testing_datasets APAVA `
  --e_layers 4 `
  --batch_size 64 `
  --n_heads 4 `
  --d_model 128 `
  --d_ff 256 `
  --augmentations flip,frequency,jitter,mask,channel,drop `
  --patch_len 50 `
  --stride 50 `
  --sampling_rate_list 200,100,50 `
  --montage_name standard_1005 `
  --channel_names C3,C4,F3,F4,F7,F8,Fp1,Fp2,O1,O2,P3,P4,T7,T8,P7,P8 `
  --use_subject_vote `
  --balance_classes `
  --classify_choice multi_class `
  --cross_val fixed `
  --des 'Exp' `
  --itr 1 `
  --learning_rate 0.0001 `
  --train_epochs 60 `
  --patience 15 `
  --num_workers 0

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "Training finished!" -ForegroundColor Green
Write-Host "Trained weights saved in: checkpoints\" -ForegroundColor Yellow
Write-Host "Evaluation scores saved in: results\" -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Cyan
