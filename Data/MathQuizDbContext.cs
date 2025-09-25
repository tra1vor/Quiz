using MathQuizApi.Models;
using Microsoft.EntityFrameworkCore;

namespace MathQuizApi.Data
{
    public class MathQuizDbContext : DbContext
    {
        public MathQuizDbContext(DbContextOptions<MathQuizDbContext> options) : base(options) { }

        public DbSet<User> Users { get; set; }
        public DbSet<Score> Scores { get; set; }
        public DbSet<Question> Questions { get; set; }
        public DbSet<UserProgress> UserProgress { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            
            modelBuilder.Entity<Score>()
                .HasOne(s => s.User)
                .WithMany(u => u.Scores)
                .HasForeignKey(s => s.UserId);

            
            modelBuilder.Entity<UserProgress>()
                .HasOne(up => up.User)
                .WithMany(u => u.Progress)
                .HasForeignKey(up => up.UserId);

            modelBuilder.Entity<UserProgress>()
                .HasOne(up => up.Question)
                .WithMany()
                .HasForeignKey(up => up.QuestionId);

           
            modelBuilder.Entity<User>()
                .HasIndex(u => u.Username)
                .IsUnique();

           
            modelBuilder.Entity<User>()
                .Property(u => u.LastScore)
                .HasDefaultValue(0);

            modelBuilder.Entity<User>()
                .Property(u => u.BonusPoints)
                .HasDefaultValue(0);
        }
    }
}
