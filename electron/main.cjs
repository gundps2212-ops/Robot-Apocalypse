const {app,BrowserWindow}=require('electron');
const path=require('node:path');
function launch(){const win=new BrowserWindow({width:1280,height:720,minWidth:800,minHeight:450,backgroundColor:'#080d18',autoHideMenuBar:true,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});win.loadFile(path.join(__dirname,'../dist/index.html'));win.webContents.setWindowOpenHandler(()=>({action:'deny'}));}
app.whenReady().then(()=>{launch();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)launch()})});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
