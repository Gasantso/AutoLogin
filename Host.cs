using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;
using System.Text.RegularExpressions;
class Host {
 [StructLayout(LayoutKind.Sequential)]
 struct Credential {
  public uint flags,type;
  public IntPtr target,comment;
  public System.Runtime.InteropServices.ComTypes.FILETIME time;
  public uint size;
  public IntPtr blob;
  public uint persist,count;
  public IntPtr attributes,alias,user;
 }
 [DllImport("advapi32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
 static extern bool CredReadW(string target,uint type,uint flags,out IntPtr result);
 [DllImport("advapi32.dll")]
 static extern void CredFree(IntPtr p);
 const string Exists = "existe", Missing = "não existe", Error = "erro";
 // A status response never unmarshals the credential or copies its fields.
 static string Probe(string target){
  IntPtr ptr;
  if(!CredReadW(target,1,0,out ptr)){
   return Marshal.GetLastWin32Error()==1168 ? Missing : Error; // ERROR_NOT_FOUND
  }
  if(ptr==IntPtr.Zero) return Error;
  CredFree(ptr);
  return Exists;
 }
 static string Status(Request req){
  string site=req.site;
  if(String.IsNullOrEmpty(site) || site.Length>253 ||
    !Regex.IsMatch(site,@"\A[a-z0-9-]+(\.[a-z0-9-]+)*\z")) return Error;
  string result=Probe("AutoLogin:https://"+site);
  if(result==Missing && req.central && site=="aluno.uninove.br")
   return Probe("https://aluno.uninove.br/seu/CENTRAL/aluno/");
  return result;
 }
 static bool OpenManager(){
  var info=new System.Diagnostics.ProcessStartInfo(
   Path.Combine(Environment.SystemDirectory,"control.exe"),"/name Microsoft.CredentialManager");
  info.UseShellExecute=false;
  using(var process=System.Diagnostics.Process.Start(info)){return process!=null;}
 }
 static object Dispatch(Request req){
  try{
   if(req==null) return Error;
   if(req.op=="status") return Status(req);
   if(req.op=="openManager") return OpenManager();
   if(req.op!=null) return Error;
   return Lookup(req.domain,req.central) ?? new object();
  }catch{return Error;}
 }
 public class Request { public string op {get;set;} public string site {get;set;} public string domain {get;set;} public bool central {get;set;} }
 static object Lookup(string domain,bool central){
  IntPtr p;
  if(domain==null || domain.Length>253 || !Regex.IsMatch(domain,@"\A[a-z0-9-]+(\.[a-z0-9-]+)*\z") ||
   (!CredReadW("AutoLogin:https://"+domain,1,0,out p) &&
    !(central && domain=="aluno.uninove.br" && CredReadW("https://aluno.uninove.br/seu/CENTRAL/aluno/",1,0,out p)))) return null;
  try{
   Credential c=(Credential)Marshal.PtrToStructure(p,typeof(Credential));
   if(c.size==0 || c.size%2!=0 || c.size>2560) return null;
   return new {user=Marshal.PtrToStringUni(c.user),pass=Marshal.PtrToStringUni(c.blob,(int)c.size/2).TrimEnd('\0')};
  }finally{CredFree(p);}
 }
 static void Main(){
  try{
   var input=new BinaryReader(Console.OpenStandardInput());
   int n=input.ReadInt32();
   if(n<1 || n>1024)return;
   var json=new JavaScriptSerializer();
   var request=json.Deserialize<Request>(System.Text.Encoding.UTF8.GetString(input.ReadBytes(n)));
   var bytes=System.Text.Encoding.UTF8.GetBytes(json.Serialize(Dispatch(request)));
   using(var output=new BinaryWriter(Console.OpenStandardOutput())){
    output.Write(bytes.Length);output.Write(bytes);
   }
  }catch{}
 }
}


