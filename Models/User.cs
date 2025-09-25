using System.ComponentModel.DataAnnotations;

namespace MathQuizApi.Models
{
    public class User
    {
        public int Id { get; set; }

        [Required, StringLength(50, MinimumLength = 2)]
        public string Username { get; set; } = string.Empty;

        [Required, EmailAddress]
        public string Email { get; set; } = string.Empty;

        public string PasswordHash { get; set; } = string.Empty;
        public string Salt { get; set; } = string.Empty; 

        public int LastScore { get; set; } 
        public int BonusPoints { get; set; } 

        public int FailedLoginAttempts { get; set; } = 0;
        public DateTime? LockoutEnd { get; set; }

     
        public ICollection<Score> Scores { get; set; } = new List<Score>();
        public ICollection<UserProgress> Progress { get; set; } = new List<UserProgress>();
    }
}
